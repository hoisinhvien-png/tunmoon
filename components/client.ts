"use client";
import { useSyncExternalStore } from "react";
import type { Answer, Round, RoundResult } from "@/lib/types";

export async function call<T = { ok: true }>(url: string, method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" = "GET", body?: unknown): Promise<T> {
  const r = await fetch(url, method === "GET" ? undefined : { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error ?? "Có lỗi xảy ra. Vui lòng thử lại."), { status: r.status });
  return data as T;
}

// ---------- Tiến độ của khách, chỉ lưu trên máy này ----------
type Guest = { stars: number; streak: number; last: string; done: Record<string, string[]>; paid: string[] };
const KEY = "tunmoon_khach";
const EMPTY: Guest = { stars: 0, streak: 0, last: "", done: {}, paid: [] };
let cache: { raw: string | null; val: Guest } = { raw: null, val: EMPTY };
const listeners = new Set<() => void>();
function readGuest(): Guest {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { /* trình duyệt chặn lưu trữ */ }
  if (raw !== cache.raw) {
    try { cache = { raw, val: raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY }; } catch { cache = { raw, val: EMPTY }; }
  }
  return cache.val;
}
export function useGuest() {
  return useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, readGuest, () => EMPTY);
}
function save(key: string, val: unknown) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* bỏ qua */ }
}
function guestRound(r: Round): RoundResult {
  const g = structuredClone(readGuest());
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  const key = `${r.kind}:${r.unit}:${today}`;
  const gained = g.paid.includes(key) ? 0 : 5;
  if (g.last !== today) {
    g.streak = g.last && Date.parse(today) - Date.parse(g.last) === 86400000 ? g.streak + 1 : 1;
    g.last = today;
    g.paid = [];
  }
  if (gained) g.paid.push(key);
  g.stars += gained;
  if (r.unit) g.done[r.unit] = [...new Set([...(g.done[r.unit] ?? []), r.kind])];
  save(KEY, g);
  listeners.forEach((f) => f());
  return { gained, stars: g.stars, unitDone: false, streak: g.streak, capped: false };
}

// ---------- Gửi kết quả; mất mạng thì giữ lại và gửi sau ----------
const QUEUE = "tunmoon_cho_gui";
type Pending = { student: number; round: Round };
const queue = (): Pending[] => { try { return JSON.parse(localStorage.getItem(QUEUE) ?? "[]"); } catch { return []; } };

export const newId = () =>
  crypto.randomUUID?.() ?? "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16));

export async function submitRound(student: number | null, unit: string | null, kind: string, answers: Answer[], id: string): Promise<RoundResult | "offline"> {
  const round: Round = { id, unit, kind, answers };
  if (!student) return guestRound(round);
  try {
    return await call<RoundResult>(`/api/students/${student}/rounds`, "POST", round);
  } catch (e) {
    const status = (e as { status?: number }).status;
    if (status && status < 500) throw e;
    save(QUEUE, [...queue().filter((p) => p.round.id !== id), { student, round }].slice(-50));
    return "offline";
  }
}
export async function flushQueue(student: number) {
  for (const p of queue().filter((x) => x.student === student)) {
    try { await call(`/api/students/${student}/rounds`, "POST", p.round); }
    catch (e) { const s = (e as { status?: number }).status; if (!s || s >= 500 || s === 401) return; }
    save(QUEUE, queue().filter((x) => x.round.id !== p.round.id));
  }
}
