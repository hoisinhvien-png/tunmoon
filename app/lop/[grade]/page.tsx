import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mascot } from "@/components/Mascot";
import { Icon, Pic } from "@/components/Pic";
import { UnitDone } from "@/components/UnitPath";
import { getLevels, lockOf } from "@/lib/access";
import { GRADE_STYLES } from "@/lib/activities";
import { getSession, getStudent } from "@/lib/auth";
import { doneKinds, listUnits } from "@/lib/content";

type P = { params: Promise<{ grade: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { return { title: `Lớp ${(await params).grade}` }; }
export default async function Page({ params }: P) {
  const g = Number((await params).grade);
  if (![1, 2, 3, 4, 5].includes(g)) notFound();
  const [units, session, student, levels] = await Promise.all([listUnits(g), getSession(), getStudent(), getLevels()]);
  const role = session?.role ?? null;
  const count = (r: typeof role) => units.filter((u, i) => !lockOf(i + 1, units.length, r, levels, u.access)).length;
  const can = count(role);
  const withAccount = count("parent");
  const done = student ? await doneKinds(student.id) : null;
  return (
    <div className="space-y-6">
      <nav aria-label="Chọn lớp" className="flex flex-wrap gap-2">{[1, 2, 3, 4, 5].map((n) => <Link key={n} href={`/lop/${n}`} aria-current={n === g ? "page" : undefined} className={`inline-flex min-h-12 items-center rounded-full border-2 px-4 text-sm font-extrabold ${GRADE_STYLES[n][n === g ? "active" : "idle"]}`}>Lớp {n}</Link>)}</nav>
      <h1 className="text-3xl font-black text-brand-dark">Các bài học lớp {g}</h1>
      {!units.length ? (
        <div className="card mx-auto max-w-lg space-y-3 text-center"><Mascot className="mx-auto h-40 w-40" /><p className="text-xl font-black text-brand-dark">Lớp {g} đang được soạn</p><p className="font-semibold text-slate-600">Bé học thử các bài lớp 1 trước nhé!</p><Link href="/lop/1" className="btn-main">Xem bài lớp 1</Link></div>
      ) : (
        <>
          {can < units.length && <p className="rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 font-semibold text-sky-950">{session ? <>Bé học được {can} trên {units.length} bài lớp {g}. Các bài còn lại chưa mở.</> : <>Bé học thử {can} bài ngay, không cần tài khoản. <Link href="/dang-ky" className="font-extrabold text-brand-primary underline">Tạo tài khoản miễn phí</Link> để học {withAccount} trên {units.length} bài.</>}</p>}
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {units.map((u, i) => {
              const lock = lockOf(i + 1, units.length, role, levels, u.access);
              return (
                <li key={u.id}>
                  <Link href={`/hoc/${u.id}`} className="flex h-full items-center gap-4 rounded-3xl border border-sky-100 bg-white p-4 shadow-card transition hover:-translate-y-1 hover:shadow-card-hover">
                    <span className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-sky-50 ${lock ? "opacity-60" : ""}`}><Pic src={u.image} className="h-14 w-14" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2 text-sm font-extrabold text-brand-sky">{u.isExtra ? "Bài bổ sung" : `Unit ${u.number}`}{lock ? <span className="inline-flex items-center gap-1 text-xs text-slate-600"><Icon name="ui-lock" className="h-5 w-5" />{lock === "login" ? "Cần đăng nhập" : lock === "paused" ? "Tạm khóa" : "Chưa mở"}</span> : <UnitDone unit={u.id} done={done && (done[u.id] ?? [])} />}</span>
                      <span lang="en" className="block text-lg leading-snug font-black text-brand-dark">{u.title}</span>
                      <span className="block text-sm font-semibold text-slate-600">{u.titleVi}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
