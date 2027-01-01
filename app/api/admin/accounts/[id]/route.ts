import { api, ApiError } from "@/lib/api";
import { needAdmin } from "@/lib/auth";
import { tx } from "@/lib/db";
import { ADMIN_LOCK } from "@/lib/first-admin";
export const PATCH = api<{ params: Promise<{ id: string }> }>(async (b, ctx) => {
  const s = await needAdmin();
  const id = Number((await ctx.params).id);
  if (!Number.isSafeInteger(id)) throw new ApiError(404, "Không tìm thấy tài khoản.");
  if (id === s.accountId) throw new ApiError(400, "Bạn không tự đổi quyền hay khóa chính mình được. Hãy nhờ quản trị viên khác.");
  await tx(async (c) => {
    await c.query(ADMIN_LOCK);
    const { rowCount: still } = await c.query("SELECT 1 FROM accounts WHERE id = $1 AND role = 'admin' AND locked_at IS NULL", [s.accountId]);
    if (!still) throw new ApiError(403, "Bạn không còn quyền quản trị.");
    let n: number | null;
    if (["parent", "teacher", "admin"].includes(b.role)) n = (await c.query("UPDATE accounts SET role = $2 WHERE id = $1 AND deleted_at IS NULL", [id, b.role])).rowCount;
    else if (typeof b.locked === "boolean") {
      n = (await c.query("UPDATE accounts SET locked_at = CASE WHEN $2 THEN coalesce(locked_at, now()) END WHERE id = $1 AND deleted_at IS NULL", [id, b.locked])).rowCount;
      if (b.locked) await c.query("DELETE FROM sessions WHERE account_id = $1", [id]);
    } else throw new ApiError(400, "Thao tác không hợp lệ.");
    if (!n) throw new ApiError(404, "Không tìm thấy tài khoản.");
  });
});
