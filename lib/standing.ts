import "server-only";
import { KINDS } from "./activities";
import { q } from "./db";

/** Tổng sao đã đạt (không trừ sao đã đổi ở cửa hàng) và thứ hạng trong khối.
 *  Chỉ trả về số của chính bé, không kèm tên hay kết quả của bạn khác. Bạn chưa có sao thì chưa xếp hạng; bằng sao thì đồng hạng. */
export async function getStanding(studentId: number, grade: number) {
  const [r] = await q<{ earned: number; rank: number; total: number }>(
    `WITH earned AS (
       SELECT p.id, coalesce(sum(t.amount) FILTER (WHERE t.reason <> 'shop'), 0)::int AS stars
       FROM student_profiles p JOIN accounts a ON a.id = p.parent_id AND a.deleted_at IS NULL AND a.locked_at IS NULL
       LEFT JOIN star_transactions t ON t.student_id = p.id
       WHERE p.current_grade = $2 AND p.deleted_at IS NULL GROUP BY p.id)
     SELECT me.stars AS earned, (count(*) FILTER (WHERE e.stars > me.stars) + 1)::int AS rank, (count(*) FILTER (WHERE e.stars > 0))::int AS total
     FROM earned me CROSS JOIN earned e WHERE me.id = $1 GROUP BY me.stars`, [studentId, grade]);
  return r ?? { earned: 0, rank: 1, total: 0 };
}

/** Các bài bé đã làm đủ mọi hoạt động, bài xong gần đây nhất đứng đầu. */
export async function finishedUnits(studentId: number): Promise<string[]> {
  const rows = await q<{ id: string }>(
    `SELECT u.ext_id AS id FROM (SELECT unit_id, kind, min(created_at) AS at FROM activity_rounds
       WHERE student_id = $1 AND kind = ANY($2) AND unit_id IS NOT NULL GROUP BY 1, 2) k JOIN units u ON u.id = k.unit_id
     GROUP BY u.id HAVING count(*) = $3 ORDER BY max(k.at) DESC, u.id DESC`, [studentId, KINDS, KINDS.length]);
  return rows.map((r) => r.id);
}
