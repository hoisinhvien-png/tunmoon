import bcrypt from "bcryptjs";
import { api, ApiError, checkLimit, clearFails, noteFail } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { parseContact } from "@/lib/contact";
import { q } from "@/lib/db";

const DUMMY = bcrypt.hashSync("khong-co-tai-khoan", 11);
export const POST = api(async (b) => {
  const c = parseContact(b.contact);
  const key = `dn:${c.value}`;
  await checkLimit(key, 8);
  const [a] = await q("SELECT id, password_hash FROM accounts WHERE (email = $1 OR phone = $2) AND deleted_at IS NULL", [c.email, c.phone]);
  const ok = await bcrypt.compare(String(b.password ?? ""), a?.password_hash ?? DUMMY);
  if (!a || !ok) {
    await noteFail(key);
    throw new ApiError(401, "Email, số điện thoại hoặc mật khẩu chưa đúng.");
  }
  await clearFails(key);
  await createSession(a.id);
});
