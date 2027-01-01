import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DayChart, type Day } from "@/components/quan-tri/DayChart";
import { getSession } from "@/lib/auth";
import { q, TODAY } from "@/lib/db";
import { PAGE_NAMES } from "@/lib/traffic";
export const metadata: Metadata = { title: "Lượt truy cập" };
export default async function Page() {
  if ((await getSession())?.role !== "admin") notFound();
  const [days, pages, [n]] = await Promise.all([
    q<Day>(`SELECT to_char(d, 'DD/MM') AS day, coalesce(sum(t.visitors), 0)::int AS visitors, coalesce(sum(t.views), 0)::int AS views, coalesce(sum(t.views) FILTER (WHERE t.audience = 'account'), 0)::int AS "accountViews"
       FROM generate_series(${TODAY} - 29, ${TODAY}, interval '1 day') d LEFT JOIN traffic_daily t ON t.day = d::date GROUP BY d ORDER BY d`),
    q(`SELECT t.page, u.title, u.grade_id AS grade, u.unit_number AS number, sum(t.views)::int AS views FROM traffic_daily t LEFT JOIN units u ON u.ext_id = t.page
       WHERE t.day > ${TODAY} - 30 GROUP BY 1, 2, 3, 4 ORDER BY views DESC, t.page LIMIT 15`),
    q(`SELECT (SELECT count(*)::int FROM accounts WHERE deleted_at IS NULL) AS accounts,
         (SELECT count(*)::int FROM accounts WHERE deleted_at IS NULL AND (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date > ${TODAY} - 30) AS fresh,
         (SELECT count(*)::int FROM activity_rounds WHERE (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date > ${TODAY} - 30) AS rounds`),
  ]);
  const sum = (k: "visitors" | "views", from: number) => days.slice(from).reduce((a, d) => a + d[k], 0);
  const fmt = (x: number) => x.toLocaleString("vi-VN");
  const nameOf = (p: (typeof pages)[number]) => (p.title ? `Lớp ${p.grade}, bài ${p.number}: ${p.title}` : PAGE_NAMES[p.page] ?? (p.page.startsWith("lop-") ? `Danh sách bài lớp ${p.page.slice(4)}` : p.page));
  return (
    <>
      <h1 className="text-3xl font-black text-brand-dark">Lượt truy cập</h1>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[["Khách hôm nay", fmt(days[29].visitors), `${fmt(days[29].views)} lượt xem trang`], ["Lượt xem 7 ngày qua", fmt(sum("views", 23)), `${fmt(sum("views", 0))} trong 30 ngày`], ["Tài khoản", fmt(n.accounts), `${fmt(n.fresh)} tài khoản mới trong 30 ngày`], ["Hoạt động đã học", fmt(n.rounds), "trong 30 ngày, chỉ tính bé có hồ sơ"]].map(([k, v, d]) => <div key={k} className="card"><dt className="text-sm font-bold text-slate-600">{k}</dt><dd className="text-3xl font-black text-brand-dark">{v}</dd><dd className="text-sm font-medium text-slate-600">{d}</dd></div>)}
      </dl>
      <DayChart days={days} />
      <section className="card"><h2 className="mb-3 text-xl font-black text-brand-dark">Trang được xem nhiều trong 30 ngày</h2>
        {pages.length ? <table className="w-full"><thead><tr className="text-left text-sm text-slate-600"><th className="py-2">Trang</th><th className="py-2 text-right">Lượt xem</th></tr></thead><tbody>{pages.map((p) => <tr key={p.page} className="border-t border-slate-100"><td className="py-2 font-semibold">{nameOf(p)}</td><td className="py-2 text-right font-bold tabular-nums">{fmt(p.views)}</td></tr>)}</tbody></table> : <p className="font-semibold text-slate-600">Chưa có lượt truy cập nào được ghi. App bắt đầu đếm từ khi bản này chạy.</p>}
      </section>
      <p className="max-w-3xl text-sm font-medium text-slate-600">Khách được đếm theo máy trong từng ngày, nên một người dùng hai máy tính là hai. Lượt xem của giáo viên và quản trị không được tính.</p>
    </>
  );
}
