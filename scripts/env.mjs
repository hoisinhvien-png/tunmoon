// Đọc tệp .env đơn giản, không ghi đè biến đã có sẵn.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = path.join(root, ".env");
if (fs.existsSync(file)) {
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*"?(.*?)"?\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}

export async function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("Chưa có DATABASE_URL. Hãy chạy: npm run cau-hinh");
    process.exit(1);
  }
  const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 10000 });
  try {
    await client.connect();
  } catch (e) {
    console.error(`\nKhông kết nối được PostgreSQL (${e.code ?? e.message}).`);
    if (e.code === "ECONNREFUSED" || /timeout/i.test(e.message))
      console.error("Máy chủ không nhận kết nối: kiểm tra PostgreSQL đang chạy, cổng 5432 đã mở và IP của máy này được phép.");
    if (e.code === "28P01") console.error("Sai tên hoặc mật khẩu trong tệp .env.");
    if (e.code === "3D000") console.error("Chưa có cơ sở dữ liệu với tên này trên máy chủ.");
    process.exit(1);
  }
  return client;
}
