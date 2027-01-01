import { createHash, timingSafeEqual } from "node:crypto";
import { api, ApiError, checkLimit, clearFails, noteFail } from "@/lib/api";
import { needSession } from "@/lib/auth";
import { ADMIN_LOCK, canClaimAdmin, HAS_ADMIN } from "@/lib/first-admin";
import { tx } from "@/lib/db";
const h = (s: string) => createHash("sha256").update(s).digest();
/** Đặt quản trị viên đầu tiên: người đang đăng nhập nhập đúng mã MA_QUAN_TRI đã đặt trên Vercel. Có quản trị viên rồi thì đường này đóng. */
export const POST = api(async (b) => {
  const s = await needSession();
  if (!(await canClaimAdmin())) throw new ApiError(404, "Không dùng được trang này.");
  const keys = [`qt:${s.accountId}`, "qt:tat-ca"];
  await checkLimit(keys[0], 5);
  await checkLimit(keys[1], 50);
  if (!timingSafeEqual(h(String(b.code ?? "").trim()), h(process.env.MA_QUAN_TRI!.trim()))) {
    for (const k of keys) await noteFail(k);
    throw new ApiError(401, "Mã chưa đúng.");
  }
  await tx(async (c) => {
    await c.query(ADMIN_LOCK);
    if ((await c.query(HAS_ADMIN)).rowCount) throw new ApiError(409, "Hệ thống đã có quản trị viên.");
    await c.query("UPDATE accounts SET role = 'admin' WHERE id = $1", [s.accountId]);
  });
  for (const k of keys) await clearFails(k);
});
