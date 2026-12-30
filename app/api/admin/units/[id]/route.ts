import { api, ApiError } from "@/lib/api";
import { needTeacher } from "@/lib/auth";
import { tx } from "@/lib/db";
export const PATCH = api<{ params: Promise<{ id: string }> }>(async (b, ctx) => {
  const s = await needTeacher();
  const ext = (await ctx.params).id;
  return tx(async (c) => {
    const { rows: [u] } = await c.query("SELECT id, grade_id FROM units WHERE ext_id = $1 FOR UPDATE", [ext]);
    if (!u) throw new ApiError(404, "Không tìm thấy bài.");
    if (b.action === "approve") {
      // Lớp 2 đến 5 chưa có đủ hình, giọng đọc và màn hình bài tập riêng nên chưa mở cho bé.
      if (u.grade_id !== 1) throw new ApiError(400, "Lớp này chưa có đủ hình và giọng đọc nên chưa phát hành được.");
      await c.query("UPDATE units SET status = 'published', reviewed_by = $2, reviewed_at = now() WHERE id = $1", [u.id, s.accountId]);
      for (const t of ["vocabularies", "dialogue_lines", "exercises"]) await c.query(`UPDATE ${t} SET review_status = 'approved' WHERE unit_id = $1`, [u.id]);
    } else if (b.action === "hide") {
      await c.query("UPDATE units SET status = 'draft', reviewed_by = NULL, reviewed_at = NULL WHERE id = $1", [u.id]);
      for (const t of ["vocabularies", "dialogue_lines", "exercises"]) await c.query(`UPDATE ${t} SET review_status = 'draft' WHERE unit_id = $1`, [u.id]);
    } else throw new ApiError(400, "Thao tác không hợp lệ.");
    return { ok: true };
  });
});
