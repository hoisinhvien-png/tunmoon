import { q } from "@/lib/db";
export const dynamic = "force-dynamic";
/** Kiểm tra app có nối được cơ sở dữ liệu không. Chỉ trả mã lỗi, không trả địa chỉ hay mật khẩu. */
export async function GET() {
  if (!process.env.DATABASE_URL) return Response.json({ coSoDuLieu: "chưa đặt DATABASE_URL" }, { status: 503 });
  try {
    const [r] = await q("SELECT count(*)::int AS n FROM units WHERE status = 'published'");
    return Response.json({ coSoDuLieu: "ổn", baiDangMo: r.n });
  } catch (e) {
    const code = (e as { code?: string }).code ?? "TIMEOUT";
    const vi: Record<string, string> = { "42P01": "nối được, nhưng chưa tạo bảng", ECONNREFUSED: "máy chủ từ chối kết nối", ETIMEDOUT: "không thấy máy chủ", "28P01": "sai tên hoặc mật khẩu", "3D000": "chưa có cơ sở dữ liệu này" };
    return Response.json({ coSoDuLieu: vi[code] ?? "không nối được", ma: code }, { status: 503 });
  }
}
