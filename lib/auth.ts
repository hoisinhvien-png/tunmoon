import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { q } from "./db";
import { ApiError } from "./api";
import type { Student } from "./types";

const COOKIE = "tm_phien";
const DAYS = 30;
const hash = (t: string) => createHash("sha256").update(t).digest("hex");

export type Session = {
  hash: string; accountId: number; name: string; role: "parent" | "teacher" | "admin"; studentId: number | null; parentOpen: boolean;
};

export async function createSession(accountId: number) {
  const token = randomBytes(32).toString("base64url");
  await q("DELETE FROM sessions WHERE expires_at < now()");
  await q(
    `INSERT INTO sessions (token_hash, account_id, student_id, expires_at)
     VALUES ($1, $2, (SELECT min(id) FROM student_profiles WHERE parent_id = $2 HAVING count(*) = 1), now() + $3 * interval '1 day')`,
    [hash(token), accountId, DAYS]);
  await q("UPDATE accounts SET last_login_at = now() WHERE id = $1", [accountId]);
  const secure = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: DAYS * 86400 });
}

export async function endSession() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) await q("DELETE FROM sessions WHERE token_hash = $1", [hash(t)]);
  jar.delete(COOKIE);
}

export const getSession = cache(async (): Promise<Session | null> => {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const [r] = await q(
    `SELECT s.token_hash AS hash, s.account_id AS "accountId", a.full_name AS name, a.role, s.student_id AS "studentId",
            coalesce(s.parent_until > now(), false) AS "parentOpen"
     FROM sessions s JOIN accounts a ON a.id = s.account_id
     WHERE s.token_hash = $1 AND s.expires_at > now() AND a.deleted_at IS NULL AND a.locked_at IS NULL`, [hash(t)]);
  return r ?? null;
});

const STUDENT_SQL = `
  SELECT p.id, p.display_name AS name, p.current_grade AS grade, p.stars,
    CASE WHEN p.last_study_date >= (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 2 THEN p.streak_days ELSE 0 END AS streak,
    p.session_limit_min AS "sessionLimit", p.daily_limit_min AS "dailyLimit",
    EXISTS (SELECT 1 FROM consents c WHERE c.student_id = p.id AND c.purpose = 'voice_basic' AND c.revoked_at IS NULL) AS voice,
    coalesce((SELECT json_agg(json_build_object('slot', i.slot, 'icon', i.icon_or_image)) FROM student_inventory v JOIN shop_items i ON i.id = v.item_id
      WHERE v.student_id = p.id AND v.is_equipped), '[]') AS outfit
  FROM student_profiles p`;

export const getStudent = cache(async (): Promise<Student | null> => {
  const s = await getSession();
  if (!s?.studentId) return null;
  const [r] = await q<Student>(`${STUDENT_SQL} WHERE p.id = $1 AND p.parent_id = $2`, [s.studentId, s.accountId]);
  return r ?? null;
});

export async function listStudents(accountId: number) {
  return q<Student>(`${STUDENT_SQL} WHERE p.parent_id = $1 ORDER BY p.id`, [accountId]);
}

export async function needSession() {
  const s = await getSession();
  if (!s) throw new ApiError(401, "Vui lòng đăng nhập.");
  return s;
}
export async function needParent() {
  const s = await needSession();
  if (!s.parentOpen) throw new ApiError(403, "Vui lòng nhập mã PIN của phụ huynh.");
  return s;
}
/** Chỉ phụ huynh của bé mới dùng được hồ sơ này. */
export async function needOwnStudent(idText: string, s: Session) {
  const id = Number(idText);
  if (!Number.isSafeInteger(id)) throw new ApiError(404, "Không tìm thấy hồ sơ.");
  const [r] = await q("SELECT id FROM student_profiles WHERE id = $1 AND parent_id = $2", [id, s.accountId]);
  if (!r) throw new ApiError(404, "Không tìm thấy hồ sơ.");
  return id;
}
export async function needTeacher() {
  const s = await needSession();
  if (s.role === "parent") throw new ApiError(403, "Trang này dành cho giáo viên.");
  return s;
}
export async function needAdmin() {
  const s = await needSession();
  if (s.role !== "admin") throw new ApiError(403, "Chỉ quản trị viên làm được việc này.");
  return s;
}
