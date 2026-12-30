import { NextResponse, type NextRequest } from "next/server";

/** Khi đặt biến MA_XEM_THU, cả trang hỏi mã trước khi vào. Bỏ biến này để mở cho mọi người. */
export function proxy(req: NextRequest) {
  const code = process.env.MA_XEM_THU;
  if (!code) return NextResponse.next();
  const [, basic] = (req.headers.get("authorization") ?? "").split(" ");
  let given = "";
  try { given = new TextDecoder().decode(Uint8Array.from(atob(basic ?? ""), (c) => c.charCodeAt(0))).split(":").slice(1).join(":"); } catch { /* mã hỏng */ }
  if (given === code) return NextResponse.next();
  return new NextResponse("Trang đang thử nghiệm. Vui lòng nhập mã xem thử.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="TunMoon dang thu nghiem", charset="UTF-8"', "content-type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" },
  });
}
