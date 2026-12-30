import bcrypt from "bcryptjs";
import { api, ApiError, checkLimit, noteFail } from "@/lib/api";
import { endSession, getSession, getStudent, needParent } from "@/lib/auth";
import { q, tx } from "@/lib/db";
import { removeStudent } from "@/lib/remove";

export const GET = api(async () => {
  const s = await getSession();
  return { account: s ? { name: s.name, role: s.role } : null, student: await getStudent() };
});

/** Xóa hẳn tài khoản phụ huynh cùng mọi dữ liệu của các con. */
export const DELETE = api(async (b) => {
  const s = await needParent();
  const key = `xoa:${s.accountId}`;
  await checkLimit(key, 5);
  const [a] = await q("SELECT password_hash FROM accounts WHERE id = $1", [s.accountId]);
  if (!(await bcrypt.compare(String(b.password ?? ""), a.password_hash))) {
    await noteFail(key);
    throw new ApiError(401, "Mật khẩu chưa đúng.");
  }
  if (s.role !== "parent") throw new ApiError(400, "Tài khoản giáo viên cần được quản trị viên hạ quyền trước khi xóa.");
  await tx(async (c) => {
    const { rows } = await c.query("SELECT id FROM student_profiles WHERE parent_id = $1", [s.accountId]);
    for (const r of rows) await removeStudent(c, r.id);
    await c.query("DELETE FROM sessions WHERE account_id = $1", [s.accountId]);
    // Người từng làm giáo viên: giữ dấu đã duyệt, bỏ tên người duyệt
    await c.query("UPDATE units SET reviewed_by = NULL WHERE reviewed_by = $1", [s.accountId]);
    await c.query("DELETE FROM accounts WHERE id = $1", [s.accountId]);
  });
  await endSession();
});
