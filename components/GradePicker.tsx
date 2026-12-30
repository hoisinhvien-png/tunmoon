"use client";
import Link from "next/link";
import { useState } from "react";
import { GRADE_STYLES } from "@/lib/activities";
export function GradePicker({ start, counts }: { start: number; counts: Record<number, number> }) {
  const [g, setG] = useState(start);
  const ready = !!counts[g];
  return (
    <>
      <div className="flex flex-col items-center gap-3 pt-1 sm:flex-row lg:justify-start">
        {ready ? <Link href={`/lop/${g}`} className="btn-main w-full sm:w-auto">🚀 Bắt đầu học ngay</Link> : <span className="btn w-full border-2 border-dashed border-slate-300 bg-white/70 text-slate-600 sm:w-auto">Lớp {g} đang được soạn</span>}
        <span className="inline-flex items-center gap-1.5 rounded-2xl border border-sky-200 bg-white/85 px-4 py-2.5 text-sm font-bold text-brand-dark" aria-live="polite">🎯 Đang chọn: <strong className="text-brand-primary">Lớp {g}</strong></span>
      </div>
      <div className="pt-2">
        <p className="mb-2.5 text-sm font-extrabold text-slate-600">Chọn khối lớp của bé:</p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 lg:justify-start">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => setG(n)} aria-pressed={g === n} className={`min-h-12 rounded-full border-2 px-4 text-sm font-extrabold transition-all ${GRADE_STYLES[n][g === n ? "active" : "idle"]}`}>
              Lớp {n}{!counts[n] && <span className="ml-1 text-xs font-bold">(sắp có)</span>}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
