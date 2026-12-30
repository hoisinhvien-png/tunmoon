"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Student } from "@/lib/types";
import { call } from "./client";
import { Mascot } from "./Mascot";
import { Icon } from "./Pic";
type Item = { id: number; name: string; icon: string; cost: number; owned: boolean; on: boolean };
export function Shop({ student, items }: { student: Student; items: Item[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const act = async (f: () => Promise<unknown>, done: string) => {
    setBusy(true); setMsg(null);
    try { await f(); setMsg({ ok: true, t: done }); router.refresh(); } catch (e) { setMsg({ ok: false, t: (e as Error).message }); }
    setBusy(false);
  };
  const url = `/api/students/${student.id}/shop`;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
      <div className="card flex flex-col items-center gap-3 bg-linear-to-b from-indigo-100 to-white text-center"><Mascot outfit={student.outfit} className="h-60 w-60" /><p className="inline-flex items-center gap-2 text-2xl font-black text-amber-800"><Icon name="ui-star" />{student.stars} sao</p></div>
      <div className="space-y-4">
        {msg && <p role="status" className={`rounded-2xl border-2 px-4 py-3 font-bold ${msg.ok ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-amber-300 bg-amber-50 text-amber-900"}`}>{msg.t}</p>}
        <ul className="grid gap-4 sm:grid-cols-3">
          {items.map((i) => (
            <li key={i.id} className="card flex flex-col items-center gap-3 text-center">
              <Icon name={i.icon} className="h-20 w-20" /><p className="text-lg font-black text-brand-dark">{i.name}</p>
              {i.owned ? <button disabled={busy} onClick={() => act(() => call(url, "PATCH", { item: i.id, on: !i.on }), i.on ? "Đã cất đi." : "TunMoon đẹp quá!")} className="btn-soft w-full px-3">{i.on ? "Cất đi" : "Đeo vào"}</button>
                : <><button disabled={busy || student.stars < i.cost} onClick={() => act(() => call(url, "POST", { item: i.id }), `Bé đã có ${i.name.toLowerCase()} cho TunMoon!`)} className="btn-main w-full px-3"><Icon name="ui-star" className="h-6 w-6" />{i.cost}</button>{student.stars < i.cost && <p className="text-sm font-bold text-slate-600">Cần thêm {i.cost - student.stars} sao</p>}</>}
            </li>
          ))}
        </ul>
        <p className="font-semibold text-slate-600">Sao chỉ có được khi học bài. Không mua sao bằng tiền.</p>
      </div>
    </div>
  );
}
