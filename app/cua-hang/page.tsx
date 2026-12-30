import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Locked } from "@/components/Locked";
import { Shop } from "@/components/Shop";
import { getSession, getStudent } from "@/lib/auth";
import { q } from "@/lib/db";
export const metadata: Metadata = { title: "Cửa hàng Sao" };
export default async function Page() {
  const [session, s] = await Promise.all([getSession(), getStudent()]);
  if (!session) return <Locked title="Cửa hàng Sao" text="Bé học để nhận sao, rồi đổi vương miện, kính râm và tên lửa cho TunMoon. Cần tài khoản miễn phí để giữ đồ của bé." />;
  if (!s) redirect("/ho-so");
  const items = await q(`SELECT i.id, i.name, i.icon_or_image AS icon, i.star_cost AS cost, v.item_id IS NOT NULL AS owned, coalesce(v.is_equipped, false) AS "on"
    FROM shop_items i LEFT JOIN student_inventory v ON v.item_id = i.id AND v.student_id = $1 WHERE i.is_active ORDER BY i.star_cost`, [s.id]);
  return <div className="space-y-6"><h1 className="text-3xl font-black text-brand-dark">Cửa hàng Sao</h1><Shop student={s} items={items} /></div>;
}
