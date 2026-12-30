import bcrypt from "bcryptjs";
import { api, ApiError, checkLimit, clearFails, noteFail } from "@/lib/api";
import { needSession } from "@/lib/auth";
import { needPin } from "@/lib/contact";
import { q } from "@/lib/db";
export const POST = api(async (b) => {
  const s = await needSession();
  if (b.lock === true) {
    await q("UPDATE sessions SET parent_until = NULL WHERE token_hash = $1", [s.hash]);
    return { ok: true };
  }
  const key = `pin:${s.accountId}`;
  await checkLimit(key, 5);
  const [a] = await q("SELECT parent_pin_hash FROM accounts WHERE id = $1", [s.accountId]);
  if (!a.parent_pin_hash || !(await bcrypt.compare(String(b.pin ?? ""), a.parent_pin_hash))) {
    await noteFail(key);
    throw new ApiError(401, "Mã PIN chưa đúng.");
  }
  await clearFails(key);
  await q("UPDATE sessions SET parent_until = now() + interval '15 minutes' WHERE token_hash = $1", [s.hash]);
});

/** Quên PIN: xác nhận bằng mật khẩu rồi đặt mã mới. */
export const PUT = api(async (b) => {
  const s = await needSession();
  const key = `doipin:${s.accountId}`;
  await checkLimit(key, 5);
  const pin = needPin(b.pin);
  const [a] = await q("SELECT password_hash FROM accounts WHERE id = $1", [s.accountId]);
  if (!(await bcrypt.compare(String(b.password ?? ""), a.password_hash))) {
    await noteFail(key);
    throw new ApiError(401, "Mật khẩu chưa đúng.");
  }
  await q("UPDATE accounts SET parent_pin_hash = $2 WHERE id = $1", [s.accountId, await bcrypt.hash(pin, 11)]);
  await q("UPDATE sessions SET parent_until = now() + interval '15 minutes' WHERE token_hash = $1", [s.hash]);
  await clearFails(key);
  await clearFails(`pin:${s.accountId}`);
});
