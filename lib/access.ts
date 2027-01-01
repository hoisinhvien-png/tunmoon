import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { getSession, getStudent, type Session } from "./auth";
import { getUnit } from "./content";
import { q } from "./db";
import type { Access } from "./types";

// ---------- Mức mở bài. Quản trị chỉnh ở trang Quản trị > Cấu hình; đây là mức dùng khi chưa chỉnh. ----------
/** guestUnits: khách học thử bấy nhiêu bài đầu mỗi lớp. accountPercent: người đăng nhập học tối đa bấy nhiêu phần trăm số bài mỗi lớp (làm tròn xuống). */
export type Levels = { guestUnits: number; accountPercent: number };
export const DEFAULT_LEVELS: Levels = { guestUnits: 2, accountPercent: 60 };
export const getLevels = cache(async (): Promise<Levels> => {
  const [r] = await q("SELECT value FROM app_settings WHERE key = 'levels'");
  return { ...DEFAULT_LEVELS, ...r?.value };
});

type Role = Session["role"] | null;
/** Số bài đầu của một lớp mở theo mức chung. Giáo viên và quản trị xem được mọi bài. */
export function openCount(total: number, role: Role, lv: Levels) {
  if (role && role !== "parent") return total;
  const guest = Math.min(lv.guestUnits, total);
  return role ? Math.max(guest, Math.floor((total * lv.accountPercent) / 100)) : guest;
}

export type Lock = null | "login" | "later" | "paused";
/** null: đang mở. "login": đăng nhập là mở. "later": đăng nhập cũng chưa mở. "paused": quản trị đang khóa bài. */
export function lockOf(rank: number, total: number, role: Role, lv: Levels, access: Access): Lock {
  if (role && role !== "parent") return null;
  if (access === "locked") return "paused";
  if (access === "all" || rank <= openCount(total, role, lv)) return null;
  if (access === "account") return role ? null : "login";
  return !role && rank <= openCount(total, "parent", lv) ? "login" : "later";
}

/** Bài có mở cho người này không, tính theo vị trí trong các bài đang phát hành cùng lớp. */
export async function unitLock(extId: string, role: Role) {
  const [rows, lv] = await Promise.all([
    q<{ id: string; access: Access }>(
      `SELECT x.ext_id AS id, x.access_mode AS access FROM units x
       WHERE x.status = 'published' AND x.grade_id = (SELECT grade_id FROM units WHERE ext_id = $1) ORDER BY x.unit_number`, [extId]),
    getLevels()]);
  const at = rows.findIndex((r) => r.id === extId);
  if (at < 0) return null;
  const count = (r: Role) => rows.filter((x, i) => !lockOf(i + 1, rows.length, r, lv, x.access)).length;
  return { total: rows.length, open: { guest: count(null), account: count("parent") }, lock: lockOf(at + 1, rows.length, role, lv, rows[at].access) };
}

export async function openUnit(id: string) {
  const [unit, session, student] = await Promise.all([getUnit(id), getSession(), getStudent()]);
  const place = unit && (await unitLock(id, session?.role ?? null));
  if (!unit || !place) notFound();
  // Giáo viên và quản trị xem thử được mà không cần tạo hồ sơ bé
  if (session?.role === "parent" && !student) redirect("/ho-so");
  return { unit, student, signedIn: !!session, ...place };
}
