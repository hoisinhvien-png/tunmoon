import { api } from "@/lib/api";
import { needOwnStudent, needParent } from "@/lib/auth";
import { q } from "@/lib/db";
/** Phụ huynh tải về toàn bộ dữ liệu của con. */
export const GET = api<{ params: Promise<{ id: string }> }>(async (_b, ctx) => {
  const id = await needOwnStudent((await ctx.params).id, await needParent());
  const one = (t: string, cols = "*") => q(`SELECT ${cols} FROM ${t} WHERE student_id = $1`, [id]);
  const [hoSo] = await q("SELECT display_name, current_grade, stars, streak_days, last_study_date, session_limit_min, daily_limit_min, created_at FROM student_profiles WHERE id = $1", [id]);
  const data = {
    hoSo, dongY: await one("consents", "purpose, policy_version, granted_at, revoked_at"),
    tuVung: await q(`SELECT v.word, p.status, p.box, p.correct_count, p.wrong_count, p.next_review_at FROM vocab_progress p JOIN vocabularies v ON v.id = p.vocab_id WHERE student_id = $1`, [id]),
    luotHoc: await one("activity_rounds", "kind, correct, total, created_at"), baiTap: await one("exercise_attempts", "exercise_id, is_correct, answer, created_at"),
    luyenNoi: await one("speaking_attempts", "vocab_id, target_kind, accuracy_score, created_at"),
    thoiGian: await one("study_logs", "study_date, duration_seconds, stars_gained"), sao: await one("star_transactions", "amount, reason, created_at"),
    phuKien: await q("SELECT i.name, v.is_equipped, v.purchased_at FROM student_inventory v JOIN shop_items i ON i.id = v.item_id WHERE v.student_id = $1", [id]),
  };
  return new Response(JSON.stringify(data, null, 2), { headers: { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="tunmoon-du-lieu-${id}.json"` } });
});
