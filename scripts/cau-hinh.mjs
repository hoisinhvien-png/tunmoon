// Tạo tệp .env trên máy này. Tệp .env không bao giờ được đưa lên Git.
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { root } from "./env.mjs";

const envFile = path.join(root, ".env");
if (fs.existsSync(envFile)) {
  console.log("Đã có tệp .env, giữ nguyên.");
  process.exit(0);
}
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
let url = "";
const note = path.join(root, "..", "Ghichu.txt");
if (fs.existsSync(note)) {
  const m = fs.readFileSync(note, "utf8").match(/postgres(?:ql)?:\/\/[^\s"'<>]+/);
  if (m) {
    const shown = m[0].replace(/:[^:@/]+@/, ":******@");
    const a = await rl.question(`Tìm thấy trong Ghichu.txt: ${shown}\nDùng địa chỉ này? (Enter = có, k = không) `);
    if (!/^k/i.test(a.trim())) url = m[0];
  }
}
while (!/^postgres(ql)?:\/\//.test(url)) {
  url = (await rl.question("Dán DATABASE_URL (postgresql://ten:matkhau@may-chu:5432/ten_csdl): ")).trim().replace(/^DATABASE_URL=/, "").replace(/^"|"$/g, "");
}
rl.close();
fs.writeFileSync(envFile, `DATABASE_URL="${url}"\n`);
console.log("Đã tạo tệp .env.");
