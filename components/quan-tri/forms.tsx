"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Levels } from "@/lib/access";
import { call } from "../client";
import { Err, Field, useSubmit } from "../forms";

export function LevelsForm({ levels }: { levels: Levels }) {
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  const [saved, setSaved] = useState(false);
  const [f, setF] = useState(levels);
  const set = (x: Partial<Levels>) => { setSaved(false); setF({ ...f, ...x }); };
  return (
    <form onSubmit={(e) => { e.preventDefault(); void run(async () => { setSaved(false); await call("/api/admin/settings", "PUT", f); setSaved(true); router.refresh(); }); }} className="card max-w-xl space-y-4">
      <h2 className="text-xl font-black text-brand-dark">Mức mở bài</h2>
      <Field label="Khách học thử bao nhiêu bài đầu mỗi lớp" type="number" min={1} max={21} value={f.guestUnits || ""} onChange={(e) => set({ guestUnits: Number(e.target.value) })} />
      <Field label="Người có tài khoản học tối đa bao nhiêu % số bài mỗi lớp" type="number" min={1} max={100} value={f.accountPercent || ""} onChange={(e) => set({ accountPercent: Number(e.target.value) })} hint={`Ví dụ lớp 1 có 17 bài: tài khoản học được ${Math.max(Math.min(f.guestUnits, 17), Math.floor((17 * f.accountPercent) / 100))} bài. Số bài được làm tròn xuống.`} />
      {saved && <p role="status" className="font-bold text-emerald-800">✓ Đã lưu, có hiệu lực ngay.</p>}
      <Err>{error}</Err>
      <button disabled={busy} className="btn-main">Lưu cấu hình</button>
    </form>
  );
}

const ROLES = [["parent", "Phụ huynh"], ["teacher", "Giáo viên"], ["admin", "Quản trị viên"]];
export function AccountActions({ id, name, role, locked, self }: { id: number; name: string; role: string; locked: boolean; self: boolean }) {
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  const send = (b: object, ask: string) => { if (confirm(ask)) void run(async () => { await call(`/api/admin/accounts/${id}`, "PATCH", b); router.refresh(); }); };
  if (self) return <span className="font-bold text-slate-600">Tài khoản của bạn</span>;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label={`Quyền của ${name}`} value={role} disabled={busy} onChange={(e) => send({ role: e.target.value }, `Đổi quyền của ${name} thành ${ROLES.find((r) => r[0] === e.target.value)![1]}?`)} className="field w-auto">{ROLES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        <button disabled={busy} onClick={() => send({ locked: !locked }, locked ? `Mở khóa tài khoản ${name}?` : `Khóa tài khoản ${name}? Người này bị đăng xuất ngay và không đăng nhập được. Dữ liệu của bé vẫn được giữ.`)} className={`btn min-h-11 px-4 py-2 text-sm ${locked ? "text-emerald-800 hover:bg-emerald-50" : "text-rose-700 hover:bg-rose-50"}`}>{locked ? "Mở khóa" : "Khóa"}</button>
      </div>
      <Err>{error}</Err>
    </div>
  );
}

export function FirstAdminForm() {
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  return (
    <form onSubmit={(e) => { e.preventDefault(); const code = new FormData(e.currentTarget).get("code"); void run(async () => { await call("/api/admin/first", "POST", { code }); router.push("/quan-tri"); router.refresh(); }); }} className="space-y-4">
      <Field label="Mã quản trị" name="code" type="password" autoComplete="off" hint="Là giá trị của biến MA_QUAN_TRI đã đặt trên Vercel." />
      <Err>{error}</Err>
      <button disabled={busy} className="btn-main w-full">Nhận quyền quản trị</button>
    </form>
  );
}
