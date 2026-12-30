import bcrypt from "bcryptjs";
import { api, ApiError, checkLimit, noteFail } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { needPassword, needPin, needText, parseContact } from "@/lib/contact";
import { q } from "@/lib/db";

export const POST = api(async (b, _c, req) => {
  const ip = `dk:${req.headers.get("x-forwarded-for") ?? ""}`;
  await checkLimit(ip, 20);
  await noteFail(ip);
  const name = needText(b.name, 100, "họ tên phụ huynh");
  const c = parseContact(b.contact);
  const [pw, pin] = await Promise.all([bcrypt.hash(needPassword(b.password), 11), bcrypt.hash(needPin(b.pin), 11)]);
  const [a] = await q(
    "INSERT INTO accounts (full_name, email, phone, password_hash, parent_pin_hash) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING id",
    [name, c.email, c.phone, pw, pin]);
  if (!a) throw new ApiError(409, "Email hoặc số điện thoại này đã có tài khoản. Hãy đăng nhập.");
  await createSession(a.id);
});
