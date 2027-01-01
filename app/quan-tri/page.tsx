import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Tags } from "@/components/quan-tri/nhan";
import { q } from "@/lib/db";
import { STATE_SQL } from "@/lib/review";
export const metadata: Metadata = { title: "Bài học" };
export default async function Page() {
  const s = await getSession();
  if (!s || s.role === "parent") notFound();
  const units = await q(`SELECT u.ext_id AS id, u.grade_id AS grade, u.unit_number AS number, u.title, u.title_vi AS vi, u.is_extra AS extra, u.status, u.access_mode AS access, ${STATE_SQL} AS state
    FROM units u ORDER BY u.grade_id, u.unit_number`);
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-black text-brand-dark">Bài học</h1>
      {[1, 2, 3, 4, 5].map((g) => {
        const list = units.filter((u) => u.grade === g);
        return (
          <details key={g} open={g === 1} className="card"><summary className="text-xl font-black text-brand-dark">Lớp {g}: đã duyệt {list.filter((u) => u.state === "approved").length}/{list.length} bài{list.some((u) => u.state === "returned") && `, ${list.filter((u) => u.state === "returned").length} bài cần sửa`}</summary>
            <ul className="mt-3 divide-y divide-slate-100">{list.map((u) => <li key={u.id}><Link href={`/quan-tri/${u.id}`} className="flex min-h-14 flex-wrap items-center justify-between gap-2 rounded-xl px-2 py-2 hover:bg-sky-50"><span><b lang="en" className="text-brand-dark">{u.extra ? "Bổ sung" : `Unit ${u.number}`}: {u.title}</b> <span className="text-slate-600">{u.vi}</span></span><Tags status={u.status} state={u.state} access={u.access} /></Link></li>)}</ul>
          </details>
        );
      })}
    </div>
  );
}
