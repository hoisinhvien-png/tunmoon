import { api } from "@/lib/api";
import { needOwnStudent, needSession } from "@/lib/auth";
import { q } from "@/lib/db";
export const POST = api(async (b) => {
  const s = await needSession();
  const id = await needOwnStudent(b.id, s);
  await q("UPDATE sessions SET student_id = $2, parent_until = NULL WHERE token_hash = $1", [s.hash, id]);
});
