import type { Metadata } from "next";
import Link from "next/link";
import { SoundTest } from "@/components/hoc/ui";
import { LockedUnit } from "@/components/Locked";
import { Pic } from "@/components/Pic";
import { UnitPath } from "@/components/UnitPath";
import { openUnit } from "@/lib/access";
import { doneKinds, getUnit } from "@/lib/content";

type P = { params: Promise<{ unit: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const u = await getUnit((await params).unit);
  return { title: u ? `Unit ${u.number}: ${u.title}` : "Bài học" };
}
export default async function Page({ params }: P) {
  const { unit, student, signedIn, total, open, lock } = await openUnit((await params).unit);
  if (lock) return <LockedUnit lock={lock} grade={unit.grade} total={total} open={open} signedIn={signedIn} />;
  const done = student ? (await doneKinds(student.id))[unit.id] ?? [] : null;
  return (
    <div className="space-y-6">
      <Link href={`/lop/${unit.grade}`} className="inline-flex min-h-11 items-center font-extrabold text-brand-primary">← Các bài lớp {unit.grade}</Link>
      <header className="flex flex-col gap-5 rounded-3xl border border-sky-200 bg-linear-to-br from-sky-100 via-blue-50 to-indigo-100 p-6 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-extrabold text-brand-sky">{unit.isExtra ? "Bài bổ sung" : `Unit ${unit.number}`} · Lớp {unit.grade}</p>
          <h1 lang="en" className="text-3xl font-black text-balance text-brand-dark sm:text-4xl">{unit.title}</h1>
          <p className="text-lg font-bold text-slate-600">{unit.titleVi}</p>
        </div>
        <ul className="grid grid-cols-4 gap-2 self-start" aria-label="Từ của bài">
          {unit.vocab.slice(0, 8).map((v) => <li key={v.id} className="flex w-18 flex-col items-center rounded-2xl bg-white/80 p-2"><Pic src={v.image} emoji={v.emoji} className="h-10 w-10" /><span lang="en" className="text-center text-xs font-extrabold text-brand-dark">{v.word}</span></li>)}
        </ul>
      </header>
      <SoundTest />
      <UnitPath unit={unit.id} done={done} />
      <section className="grid gap-4 md:grid-cols-2">
        <div className="card"><h2 className="text-lg font-black text-brand-dark">Chơi cùng bố mẹ</h2><p className="mt-1 font-semibold text-slate-700">{unit.activity}</p></div>
        <div className="card"><h2 className="text-lg font-black text-brand-dark">Việc tốt hôm nay</h2><p lang="en" className="mt-1 text-lg font-extrabold text-brand-primary">{unit.valueEn}</p><p className="font-semibold text-slate-700">{unit.valueVi}</p></div>
      </section>
    </div>
  );
}
