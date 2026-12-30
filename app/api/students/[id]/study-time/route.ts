import { api } from "@/lib/api";
import { needOwnStudent, needSession } from "@/lib/auth";
import { q, TODAY } from "@/lib/db";
export const POST = api<{ params: Promise<{ id: string }> }>(async (b, ctx) => {
  const id = await needOwnStudent((await ctx.params).id, await needSession());
  const sec = Math.max(0, Math.min(60, Math.round(Number(b.seconds) || 0)));
  const [r] = await q(
    `INSERT INTO study_logs (student_id, study_date, duration_seconds) VALUES ($1, ${TODAY}, $2)
     ON CONFLICT (student_id, study_date) DO UPDATE SET duration_seconds = study_logs.duration_seconds + EXCLUDED.duration_seconds
     RETURNING duration_seconds AS today`, [id, sec]);
  return r;
});
