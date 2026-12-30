import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { q } from "@/lib/db";
export const metadata: Metadata = { title: "Duyệt bài" };
export default async function Page() {
  const s = await getSession();
  if (!s || s.role === "parent") notFound();
  const units = await q(`SELECT u.ext_id AS id, u.grade_id AS grade, u.unit_number AS number, u.title, u.title_vi AS vi, u.is_extra AS extra, u.status, to_char(u.reviewed_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY') AS at, a.full_name AS by
    FROM units u LEFT JOIN accounts a ON a.id = u.reviewed_by ORDER BY u.grade_id, u.unit_number`);
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-black text-brand-dark">Duyệt bài</h1>
      {[1, 2, 3, 4, 5].map((g) => {
        const list = units.filter((u) => u.grade === g);
        return (
          <details key={g} open={g === 1} className="card"><summary className="text-xl font-black text-brand-dark">Lớp {g}: đã duyệt {list.filter((u) => u.at).length}/{list.length} bài</summary>
            <ul className="mt-3 divide-y divide-slate-100">{list.map((u) => <li key={u.id}><Link href={`/quan-tri/${u.id}`} className="flex min-h-14 flex-wrap items-center justify-between gap-2 rounded-xl px-2 py-2 hover:bg-sky-50"><span><b lang="en" className="text-brand-dark">{u.extra ? "Bổ sung" : `Unit ${u.number}`}: {u.title}</b> <span className="text-slate-600">{u.vi}</span></span><span className="flex gap-2 text-xs font-extrabold"><span className={`rounded-full px-2.5 py-1 ${u.status === "published" ? "bg-emerald-100 text-emerald-900" : "bg-slate-100 text-slate-700"}`}>{u.status === "published" ? "Bé đang thấy" : "Bản nháp"}</span><span className={`rounded-full px-2.5 py-1 ${u.at ? "bg-sky-100 text-sky-900" : "bg-amber-100 text-amber-900"}`}>{u.at ? `Đã duyệt ${u.at}` : "Chưa duyệt"}</span></span></Link></li>)}</ul>
          </details>
        );
      })}
    </div>
  );
}
