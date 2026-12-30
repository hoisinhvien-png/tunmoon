import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { q } from "./db";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

/** Bọc route: chặn yêu cầu từ trang khác, đọc JSON, trả lỗi dễ hiểu. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function api<C>(fn: (body: any, ctx: C, req: Request) => Promise<unknown>) {
  return async (req: Request, ctx: C) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let body: any = {};
      if (req.method !== "GET") {
        const origin = req.headers.get("origin");
        const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
        if (origin && new URL(origin).host !== host) throw new ApiError(403, "Yêu cầu không hợp lệ.");
        if (!req.headers.get("content-type")?.startsWith("application/json")) throw new ApiError(415, "Yêu cầu không hợp lệ.");
        body = await req.json().catch(() => { throw new ApiError(400, "Dữ liệu gửi lên không đọc được."); });
        if (!body || typeof body !== "object") throw new ApiError(400, "Dữ liệu gửi lên không đọc được.");
      }
      const out = await fn(body, ctx, req);
      return out instanceof Response ? out : NextResponse.json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
      console.error(e);
      return NextResponse.json({ error: "Máy chủ đang bận. Vui lòng thử lại sau." }, { status: 500 });
    }
  };
}

/** Đếm số lần sai trong cơ sở dữ liệu, vì trên Vercel mỗi yêu cầu có thể vào một máy chủ khác. */
const keyHash = (k: string) => createHash("sha256").update(k).digest("hex");
export async function checkLimit(key: string, max: number) {
  const [f] = await q("SELECT n FROM login_fails WHERE key_hash = $1 AND until > now()", [keyHash(key)]);
  if (f && f.n >= max) throw new ApiError(429, "Sai quá nhiều lần. Vui lòng thử lại sau 10 phút.");
}
export async function noteFail(key: string) {
  await q("DELETE FROM login_fails WHERE until < now()");
  await q(`INSERT INTO login_fails (key_hash, n, until) VALUES ($1, 1, now() + interval '10 minutes')
    ON CONFLICT (key_hash) DO UPDATE SET n = login_fails.n + 1, until = EXCLUDED.until`, [keyHash(key)]);
}
export const clearFails = (key: string) => q("DELETE FROM login_fails WHERE key_hash = $1", [keyHash(key)]);
