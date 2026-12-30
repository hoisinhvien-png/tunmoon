import "server-only";
import { notFound, redirect } from "next/navigation";
import { getSession, getStudent, type Session } from "./auth";
import { getUnit } from "./content";
import { q } from "./db";

// ---------- Mức mở bài. Muốn đổi thì sửa hai số này. ----------
/** Khách chưa đăng nhập được học thử bấy nhiêu bài đầu của mỗi lớp. */
export const GUEST_UNITS = 2;
/** Người đã đăng nhập được học tối đa bấy nhiêu phần trăm số bài của mỗi lớp (làm tròn xuống). */
export const ACCOUNT_PERCENT = 60;

type Role = Session["role"] | null;
/** Số bài đầu của một lớp đang mở. Giáo viên và quản trị xem được mọi bài để duyệt. */
export function openCount(total: number, role: Role) {
  if (role && role !== "parent") return total;
  const guest = Math.min(GUEST_UNITS, total);
  return role ? Math.max(guest, Math.floor((total * ACCOUNT_PERCENT) / 100)) : guest;
}

/** Vị trí của bài trong các bài đang phát hành cùng lớp. */
export async function unitPlace(extId: string): Promise<{ rank: number; total: number } | null> {
  const [r] = await q(
    `SELECT count(*)::int AS total, (count(*) FILTER (WHERE x.unit_number <= u.unit_number))::int AS rank
     FROM units u JOIN units x ON x.grade_id = u.grade_id AND x.status = 'published'
     WHERE u.ext_id = $1 AND u.status = 'published' GROUP BY u.id`, [extId]);
  return r ?? null;
}

export type Lock = null | "login" | "later";
/** null: đang mở. "login": đăng nhập là mở. "later": đăng nhập cũng chưa mở. */
export function lockOf(rank: number, total: number, role: Role): Lock {
  if (rank <= openCount(total, role)) return null;
  return !role && rank <= openCount(total, "parent") ? "login" : "later";
}

export async function openUnit(id: string) {
  const [unit, place, session, student] = await Promise.all([getUnit(id), unitPlace(id), getSession(), getStudent()]);
  if (!unit || !place) notFound();
  if (session && !student) redirect("/ho-so");
  return { unit, student, signedIn: !!session, total: place.total, lock: lockOf(place.rank, place.total, session?.role ?? null) };
}
