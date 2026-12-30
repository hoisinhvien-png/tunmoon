import { api, ApiError } from "@/lib/api";
import { needOwnStudent, needParent } from "@/lib/auth";
import { POLICY_VERSION } from "@/lib/activities";
import { needText } from "@/lib/contact";
import { q, tx } from "@/lib/db";
import { removeStudent } from "@/lib/remove";

type C = { params: Promise<{ id: string }> };
export const PATCH = api<C>(async (b, ctx) => {
  const s = await needParent();
  const id = await needOwnStudent((await ctx.params).id, s);
  if (b.name !== undefined) await q("UPDATE student_profiles SET display_name = $2 WHERE id = $1", [id, needText(b.name, 50, "tên gọi của bé")]);
  if (b.grade !== undefined) {
    if (![1, 2, 3, 4, 5].includes(b.grade)) throw new ApiError(400, "Vui lòng chọn lớp.");
    await q("UPDATE student_profiles SET current_grade = $2 WHERE id = $1", [id, b.grade]);
  }
  for (const [k, col] of [["sessionLimit", "session_limit_min"], ["dailyLimit", "daily_limit_min"]] as const) {
    if (b[k] === undefined) continue;
    if (!Number.isInteger(b[k]) || b[k] < 5 || b[k] > 180) throw new ApiError(400, "Thời gian từ 5 đến 180 phút.");
    await q(`UPDATE student_profiles SET ${col} = $2 WHERE id = $1`, [id, b[k]]);
  }
  if (b.voice === true)
    await q(`INSERT INTO consents (account_id, student_id, purpose, policy_version) SELECT $1, $2, 'voice_basic', $3
      WHERE NOT EXISTS (SELECT 1 FROM consents WHERE student_id = $2 AND purpose = 'voice_basic' AND revoked_at IS NULL)`, [s.accountId, id, POLICY_VERSION]);
  if (b.voice === false) await q("UPDATE consents SET revoked_at = now() WHERE student_id = $1 AND purpose = 'voice_basic' AND revoked_at IS NULL", [id]);
});
export const DELETE = api<C>(async (_b, ctx) => {
  const s = await needParent();
  const id = await needOwnStudent((await ctx.params).id, s);
  await tx((c) => removeStudent(c, id));
});
