"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Access } from "@/lib/types";
import { call } from "../client";
import { Err, useSubmit } from "../forms";

const MODES: [Access, string][] = [["auto", "Theo mức chung"], ["locked", "Khóa, không ai học được"], ["account", "Mở cho người có tài khoản"], ["all", "Mở cho mọi người, kể cả khách"]];
export function ReviewButtons({ id, version, published, approved, access, admin }: { id: string; version: number; published: boolean; approved: boolean; access: Access; admin: boolean }) {
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  const [back, setBack] = useState(false);
  const send = (body: object) => void run(async () => { await call(`/api/admin/units/${id}`, "PATCH", body); setBack(false); router.refresh(); });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        {!(approved && published) && <button disabled={busy} onClick={() => send({ action: "approve", version })} className="btn-main">{published ? "Duyệt bài" : "Duyệt và phát hành"}</button>}
        <Link href={`/quan-tri/${id}/sua`} className="btn-soft">Sửa bài</Link>
        <button disabled={busy} onClick={() => setBack(!back)} aria-expanded={back} className="btn-soft">Trả lại kèm ghi chú</button>
        {published && <Link href={`/hoc/${id}`} className="btn-soft">Học thử</Link>}
      </div>
      {back && (
        <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); send({ action: "return", note: f.get("note"), hide: f.get("hide") === "on" }); }} className="space-y-3 rounded-2xl bg-slate-50 p-4">
          <label className="block space-y-1.5"><span className="block text-sm font-extrabold text-slate-700">Cần sửa gì?</span><textarea name="note" required maxLength={1000} rows={3} className="field" placeholder="Ví dụ: phiên âm của từ cake chưa đúng" /></label>
          <label className="flex items-center gap-3 font-semibold"><input type="checkbox" name="hide" defaultChecked className="h-6 w-6 shrink-0" />Ẩn bài khỏi các bé cho tới khi được duyệt lại</label>
          <button disabled={busy} className="btn-main">Trả lại bài</button>
        </form>
      )}
      {admin && (
        <label className="block max-w-md space-y-1.5"><span className="block text-sm font-extrabold text-slate-700">Khóa hoặc mở riêng bài này (chỉ admin)</span>
          <select value={access} disabled={busy} onChange={(e) => send({ action: "access", mode: e.target.value })} className="field">{MODES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        </label>
      )}
      <Err>{error}</Err>
    </div>
  );
}
