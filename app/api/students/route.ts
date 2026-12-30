import { api, ApiError } from "@/lib/api";
import { listStudents, needParent, needSession } from "@/lib/auth";
import { POLICY_VERSION } from "@/lib/activities";
import { needText } from "@/lib/contact";
import { tx } from "@/lib/db";

export const GET = api(async () => listStudents((await needSession()).accountId));

export const POST = api(async (b) => {
  const s = await needSession();
  // Hồ sơ đầu tiên tạo ngay sau khi đăng ký; từ hồ sơ thứ hai cần mã PIN.
  const list = await listStudents(s.accountId);
  if (list.length) await needParent();
  if (list.length >= 6) throw new ApiError(400, "Mỗi tài khoản có tối đa 6 hồ sơ.");
  const name = needText(b.name, 50, "tên gọi của bé");
  const grade = Number(b.grade);
  if (![1, 2, 3, 4, 5].includes(grade)) throw new ApiError(400, "Vui lòng chọn lớp.");
  if (b.consentLearning !== true) throw new ApiError(400, "Cần phụ huynh đồng ý lưu tiến độ học để tạo hồ sơ.");
  const id = await tx(async (c) => {
    const { rows: [p] } = await c.query("INSERT INTO student_profiles (parent_id, display_name, current_grade) VALUES ($1,$2,$3) RETURNING id", [s.accountId, name, grade]);
    for (const purpose of ["learning_data", ...(b.consentVoice === true ? ["voice_basic"] : [])])
      await c.query("INSERT INTO consents (account_id, student_id, purpose, policy_version) VALUES ($1,$2,$3,$4)", [s.accountId, p.id, purpose, POLICY_VERSION]);
    await c.query("UPDATE sessions SET student_id = $2 WHERE token_hash = $1", [s.hash, p.id]);
    return p.id;
  });
  return { id };
});
