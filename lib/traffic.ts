import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { q, TODAY } from "./db";

const FIXED: Record<string, string> = { "/": "trang-chu", "/hoc/on-tap": "on-tap", "/so-tay": "so-tay", "/cua-hang": "cua-hang", "/phu-huynh": "phu-huynh", "/dang-ky": "dang-ky", "/dang-nhap": "dang-nhap", "/ho-so": "ho-so", "/quyen-rieng-tu": "quyen-rieng-tu" };
export const PAGE_NAMES: Record<string, string> = { "trang-chu": "Trang chủ", "on-tap": "Ôn từ mỗi ngày", "so-tay": "Sổ tay", "cua-hang": "Cửa hàng Sao", "phu-huynh": "Góc Phụ huynh", "dang-ky": "Đăng ký", "dang-nhap": "Đăng nhập", "ho-so": "Chọn hồ sơ", "quyen-rieng-tu": "Quyền riêng tư" };
/** Gộp đường dẫn về một số trang biết trước, để không lưu gì lạ do người ngoài gửi lên. */
export function pageOf(path: string): string | null {
  if (FIXED[path]) return FIXED[path];
  const m = path.match(/^\/lop\/([1-5])$/) ?? path.match(/^\/hoc\/(l[1-5]-u\d\d)(?:\/[a-z-]+)?$/);
  return m ? (m[1].length === 1 ? `lop-${m[1]}` : m[1]) : null;
}

let salt: { day: string; value: string } | null = null;
async function saltOf(day: string) {
  if (salt?.day !== day) {
    const [r] = await q("INSERT INTO traffic_salt (day, salt) VALUES ($1, $2) ON CONFLICT (day) DO UPDATE SET day = EXCLUDED.day RETURNING salt", [day, randomBytes(32).toString("hex")]);
    salt = { day, value: r.salt };
    await q(`DELETE FROM traffic_seen WHERE day < ${TODAY}`);
    await q(`DELETE FROM traffic_salt WHERE day < ${TODAY}`);
  }
  return salt.value;
}

export async function countView(path: string, signedIn: boolean, ip: string, agent: string) {
  const page = pageOf(path);
  if (!page || /bot|crawl|spider|preview/i.test(agent)) return;
  const day = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  const hash = createHmac("sha256", await saltOf(day)).update(`${ip}|${agent}`).digest("hex");
  await q(
    `WITH v AS (INSERT INTO traffic_seen (day, hash) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING 1)
     INSERT INTO traffic_daily (day, audience, page, views, visitors) SELECT $1, $3, $4, 1, count(*) FROM v
     ON CONFLICT (day, audience, page) DO UPDATE SET views = traffic_daily.views + 1, visitors = traffic_daily.visitors + EXCLUDED.visitors`,
    [day, hash, signedIn ? "account" : "guest", page]);
}
