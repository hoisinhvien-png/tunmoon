import "server-only";
import type { PoolClient } from "pg";
/** Xóa hẳn hồ sơ của bé và toàn bộ dữ liệu đi kèm. */
export async function removeStudent(c: PoolClient, id: number) {
  await c.query("UPDATE sessions SET student_id = NULL WHERE student_id = $1", [id]);
  for (const t of ["vocab_progress", "exercise_attempts", "speaking_attempts", "study_logs", "star_transactions", "student_inventory", "activity_rounds", "consents"])
    await c.query(`DELETE FROM ${t} WHERE student_id = $1`, [id]);
  await c.query("DELETE FROM student_profiles WHERE id = $1", [id]);
}
