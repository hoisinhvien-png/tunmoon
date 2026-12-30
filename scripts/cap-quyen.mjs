// Cấp quyền duyệt bài: npm run cap-quyen -- email@example.com teacher
import { connect } from "./env.mjs";
const [contact, role = "teacher"] = process.argv.slice(2);
if (!contact || !["teacher", "admin", "parent"].includes(role)) {
  console.log("Cách dùng: npm run cap-quyen -- <email hoặc số điện thoại đã đăng ký> <teacher|admin|parent>");
  process.exit(1);
}
const db = await connect();
const r = await db.query("UPDATE accounts SET role = $2 WHERE (email = lower($1) OR phone = $1) AND deleted_at IS NULL RETURNING full_name", [contact, role]);
console.log(r.rowCount ? `Đã đặt quyền ${role} cho ${r.rows[0].full_name}.` : "Không tìm thấy tài khoản. Hãy đăng ký trong app trước.");
await db.end();
