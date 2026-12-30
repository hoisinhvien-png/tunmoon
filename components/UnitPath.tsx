"use client";
import Link from "next/link";
import { ACTIVITIES } from "@/lib/activities";
import { useGuest } from "./client";
import { Icon } from "./Pic";

export function UnitPath({ unit, done }: { unit: string; done: string[] | null }) {
  const guest = useGuest();
  const d = done ?? guest.done[unit] ?? [];
  const next = ACTIVITIES.find((a) => !d.includes(a.kind));
  return (
    <section aria-label="Các hoạt động của bài">
      <div className="mb-4 flex items-center gap-3">
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-sky-100"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(d.length / ACTIVITIES.length) * 100}%` }} /></div>
        <span className="text-sm font-extrabold text-slate-700">{d.length}/{ACTIVITIES.length} hoạt động</span>
      </div>
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ACTIVITIES.map((a, i) => {
          const ok = d.includes(a.kind);
          const now = next?.kind === a.kind;
          return (
            <li key={a.kind}>
              <Link href={`/hoc/${unit}/${a.kind}`} className={`relative flex h-full items-center gap-4 rounded-3xl border-2 bg-white p-4 shadow-card transition hover:-translate-y-1 hover:shadow-card-hover sm:flex-col sm:items-start ${now ? "border-brand-primary ring-4 ring-blue-100" : "border-sky-100"}`}>
                <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border ${a.color}`}><Icon name={a.icon} className="h-10 w-10" /></span>
                <span className="min-w-0 flex-1"><span className="block text-lg font-black text-brand-dark">{i + 1}. {a.title}</span><span className="block text-sm font-semibold text-slate-600">{a.desc}</span></span>
                {ok ? <span className="absolute top-3 right-3 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-black text-white">✓ Xong</span> : now && <span className="absolute top-3 right-3 rounded-full bg-brand-primary px-2.5 py-1 text-xs font-black text-white">{d.length ? "Học tiếp" : "Bắt đầu"}</span>}
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
export function UnitDone({ unit, done }: { unit: string; done: string[] | null }) {
  const guest = useGuest();
  const n = (done ?? guest.done[unit] ?? []).length;
  if (!n) return null;
  return n >= ACTIVITIES.length ? <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-black text-white">✓ Xong</span> : <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-black text-sky-900">{n}/{ACTIVITIES.length}</span>;
}
