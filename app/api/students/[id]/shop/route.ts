import { api, ApiError } from "@/lib/api";
import { needOwnStudent, needSession } from "@/lib/auth";
import { tx } from "@/lib/db";
type C = { params: Promise<{ id: string }> };
/** Đổi sao lấy phụ kiện. Trừ sao và giao đồ trong cùng một giao dịch. */
export const POST = api<C>(async (b, ctx) => {
  const id = await needOwnStudent((await ctx.params).id, await needSession());
  return tx(async (c) => {
    const { rows: [item] } = await c.query("SELECT id, star_cost, slot FROM shop_items WHERE id = $1 AND is_active", [Number(b.item) || 0]);
    if (!item) throw new ApiError(404, "Không có món này.");
    const { rows: [st] } = await c.query("SELECT stars FROM student_profiles WHERE id = $1 FOR UPDATE", [id]);
    const own = await c.query("SELECT 1 FROM student_inventory WHERE student_id = $1 AND item_id = $2", [id, item.id]);
    if (own.rowCount) throw new ApiError(409, "Bé đã có món này rồi.");
    if (st.stars < item.star_cost) throw new ApiError(400, `Bé cần thêm ${item.star_cost - st.stars} sao nữa.`);
    await c.query("INSERT INTO star_transactions (student_id, amount, reason, ref_key) VALUES ($1,$2,'shop',$3)", [id, -item.star_cost, `shop:${item.id}`]);
    await c.query("INSERT INTO student_inventory (student_id, item_id, is_equipped) VALUES ($1,$2,TRUE)", [id, item.id]);
    const { rows: [p] } = await c.query("UPDATE student_profiles SET stars = stars - $2 WHERE id = $1 RETURNING stars", [id, item.star_cost]);
    return { stars: p.stars };
  });
});
/** Đeo hoặc cất phụ kiện. */
export const PATCH = api<C>(async (b, ctx) => {
  const id = await needOwnStudent((await ctx.params).id, await needSession());
  return tx(async (c) => {
    const r = await c.query("UPDATE student_inventory SET is_equipped = $3 WHERE student_id = $1 AND item_id = $2", [id, Number(b.item) || 0, b.on === true]);
    if (!r.rowCount) throw new ApiError(404, "Bé chưa có món này.");
    return { ok: true };
  });
});
