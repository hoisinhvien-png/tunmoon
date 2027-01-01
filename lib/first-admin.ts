import "server-only";
import { q } from "./db";
export const HAS_ADMIN = "SELECT 1 FROM accounts WHERE role = 'admin' AND deleted_at IS NULL AND locked_at IS NULL LIMIT 1";
/** Mọi thay đổi quyền chạy lần lượt, để không bao giờ mất hết quản trị viên. */
export const ADMIN_LOCK = "SELECT pg_advisory_xact_lock(20261231)";
export async function canClaimAdmin() {
  if ((process.env.MA_QUAN_TRI ?? "").trim().length < 12) return false;
  return !(await q(HAS_ADMIN)).length;
}
