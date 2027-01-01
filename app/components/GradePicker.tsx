"use client";
import Link from "next/link";
import { useState } from "react";
import { GRADE_STYLES } from "@/lib/activities";
export function GradePicker({ start, counts }: { start: number; counts: Record<number, number> }) {
  const [g, setG] = useState(start);
  const ready = !!counts[g];
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-white bg-white/80 p-3 shadow-sm md:flex-row md:items-center">
      <p className="text-sm font-extrabold text-slate-600">Chọn lớp của bé:</p>
      <div className="flex flex-1 flex-wrap items-center gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" onClick={() => setG(n)} aria-pressed={g === n} className={`min-h-11 rounded-full border-2 px-3.5 text-sm font-extrabold transition-all ${GRADE_STYLES[n][g === n ? "active" : "idle"]}`}>
            Lớp {n}{!counts[n] && <span className="ml-1 text-xs font-bold">(sắp có)</span>}
          </button>
        ))}
      </div>
      {ready ? <Link href={`/lop/${g}`} className="btn-main w-full md:w-auto">🚀 Bắt đầu học lớp {g}</Link> : <span className="btn w-full border-2 border-dashed border-slate-300 bg-white/70 text-slate-600 md:w-auto">Lớp {g} đang được soạn</span>}
    </div>
  );
}
