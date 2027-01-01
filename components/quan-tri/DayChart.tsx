"use client";
import { useState } from "react";
export type Day = { day: string; visitors: number; views: number; accountViews: number };
/** Cột số khách mỗi ngày. Chạm hoặc rê vào cột để xem số; bảng số đầy đủ ở dưới. */
export function DayChart({ days }: { days: Day[] }) {
  const [at, setAt] = useState<number | null>(null);
  const peak = Math.max(...days.map((d) => d.visitors));
  const step = [1, 2, 5].flatMap((m) => [0, 1, 2, 3, 4, 5].map((p) => m * 10 ** p)).sort((a, b) => a - b).find((s) => s * 4 >= peak) ?? 1e6;
  const top = step * 4;
  const d = at === null ? null : days[at];
  return (
    <section className="card">
      <h2 className="text-xl font-black text-brand-dark">Số khách mỗi ngày trong 30 ngày qua</h2>
      <p aria-live="polite" className="mb-3 min-h-6 font-semibold text-slate-600">{d ? <><b className="text-brand-dark">{d.day}</b>: {d.visitors} khách, {d.views} lượt xem trang</> : "Rê chuột hoặc chạm vào cột để xem số."}</p>
      <div className="flex gap-2">
        <div className="flex h-48 flex-col-reverse justify-between text-right text-xs leading-none text-slate-600 tabular-nums" aria-hidden>{[0, 1, 2, 3, 4].map((k) => <span key={k}>{k * step}</span>)}</div>
        <div className="min-w-0 flex-1">
          <div className="relative flex h-48 border-b border-slate-300" onMouseLeave={() => setAt(null)}>
            {[1, 2, 3, 4].map((k) => <span key={k} className="absolute inset-x-0 border-t border-slate-100" style={{ bottom: `${k * 25}%` }} aria-hidden />)}
            {days.map((x, i) => <button key={x.day} type="button" aria-label={`${x.day}: ${x.visitors} khách, ${x.views} lượt xem trang`} onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} onClick={() => setAt(i)} className="relative flex h-full flex-1 items-end justify-center px-px"><span className={`block w-full max-w-6 rounded-t-sm sm:rounded-t ${at === i ? "bg-brand-dark" : "bg-brand-primary"}`} style={{ height: `${(x.visitors / top) * 100}%` }} /></button>)}
          </div>
          <div className="mt-1 flex justify-between text-xs text-slate-600 tabular-nums" aria-hidden>{[0, 10, 20, 29].map((i) => <span key={i}>{days[i].day}</span>)}</div>
        </div>
      </div>
      <details className="mt-4"><summary className="font-bold text-brand-primary">Xem bảng số</summary>
        <table className="mt-2 w-full text-sm"><thead><tr className="text-right text-slate-600"><th className="py-1 text-left">Ngày</th><th>Khách</th><th>Lượt xem</th><th>Từ tài khoản</th></tr></thead><tbody>{[...days].reverse().map((x) => <tr key={x.day} className="border-t border-slate-100 text-right tabular-nums"><td className="py-1 text-left">{x.day}</td><td>{x.visitors}</td><td>{x.views}</td><td>{x.accountViews}</td></tr>)}</tbody></table>
      </details>
    </section>
  );
}
