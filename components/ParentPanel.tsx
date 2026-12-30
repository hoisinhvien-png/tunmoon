"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { Student } from "@/lib/types";
import { call } from "./client";
import { Err, Field, NewStudent, useSubmit } from "./forms";

export type Report = Student & { known: number; met: number; weekSeconds: number; todaySeconds: number; days: { day: string; sec: number }[]; weak: { word: string; meaning: string; wrong: number }[]; unitsDone: number };
const mins = (s: number) => (s > 0 && s < 60 ? "dưới 1 phút" : `${Math.round(s / 60)} phút`);

export function ParentPanel({ reports, role }: { reports: Report[]; role: string }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-black text-brand-dark">Góc Phụ huynh</h1>
        <button onClick={async () => { await call("/api/parent/unlock", "POST", { lock: true }).catch(() => {}); router.push("/"); router.refresh(); }} className="btn-soft">Khóa lại</button>
      </div>
      {reports.map((r) => <Child key={r.id} r={r} />)}
      {adding ? <NewStudent first={false} /> : reports.length < 6 && <button onClick={() => setAdding(true)} className="btn-soft w-full">+ Thêm hồ sơ cho bé khác</button>}
      {role === "parent" && <DeleteAccount />}
    </div>
  );
}

function Child({ r }: { r: Report }) {
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  const [saved, setSaved] = useState("");
  const box = useRef<HTMLDialogElement>(null);
  const patch = (b: object, ok: string) => void run(async () => { setSaved(""); await call(`/api/students/${r.id}`, "PATCH", b); setSaved(ok); router.refresh(); });
  const top = Math.max(60, ...r.days.map((d) => d.sec));
  return (
    <section className="card space-y-5" aria-label={`Hồ sơ ${r.name}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-2xl font-black text-brand-dark">{r.name}</h2><span className="font-bold text-slate-600">Lớp {r.grade}</span></div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Từ đã thuộc", `${r.known}/${r.met} từ đã gặp`], ["Bài đã xong", `${r.unitsDone} bài`], ["Học 7 ngày qua", mins(r.weekSeconds)], ["Chuỗi ngày học", `${r.streak} ngày`]].map(([k, v]) => <div key={k} className="rounded-2xl bg-sky-50 p-3"><dt className="text-sm font-bold text-slate-600">{k}</dt><dd className="text-lg font-black text-brand-dark">{v}</dd></div>)}
      </dl>
      <div className="grid gap-5 md:grid-cols-2">
        <div><h3 className="mb-2 font-black text-brand-dark">Thời gian học mỗi ngày</h3>
          <ul className="space-y-1.5">{r.days.map((d) => <li key={d.day} className="flex items-center gap-2 text-sm font-bold text-slate-700"><span className="w-12 tabular-nums">{d.day}</span><span className="h-4 flex-1 rounded-r bg-slate-100"><span className="block h-full rounded-r bg-brand-primary" style={{ width: `${(d.sec / top) * 100}%` }} /></span><span className="w-24 text-right">{mins(d.sec)}</span></li>)}</ul>
        </div>
        <div><h3 className="mb-2 font-black text-brand-dark">Từ còn yếu</h3>
          {r.weak.length ? <ul className="flex flex-wrap gap-2">{r.weak.map((w) => <li key={w.word} className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-bold text-rose-950"><span lang="en">{w.word}</span>: {w.meaning}</li>)}</ul> : <p className="font-semibold text-slate-600">Chưa có từ nào cần chú ý.</p>}
        </div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); patch({ name: f.get("name"), grade: Number(f.get("grade")), sessionLimit: Number(f.get("s")), dailyLimit: Number(f.get("d")) }, "Đã lưu."); }} className="grid items-end gap-3 border-t border-slate-100 pt-4 sm:grid-cols-5">
        <Field label="Tên gọi" name="name" defaultValue={r.name} maxLength={50} />
        <label className="block space-y-1.5"><span className="block text-sm font-extrabold text-slate-700">Lớp</span><select name="grade" defaultValue={r.grade} className="field">{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>Lớp {n}</option>)}</select></label>
        <Field label="Nghỉ sau (phút)" name="s" type="number" min={5} max={180} defaultValue={r.sessionLimit} />
        <Field label="Tối đa mỗi ngày (phút)" name="d" type="number" min={5} max={180} defaultValue={r.dailyLimit} />
        <button disabled={busy} className="btn-main px-3">Lưu</button>
      </form>
      <label className="flex items-start gap-3 font-semibold"><input type="checkbox" checked={r.voice} disabled={busy} onChange={(e) => patch({ voice: e.target.checked }, e.target.checked ? "Đã bật micro luyện nói." : "Đã tắt micro luyện nói.")} className="mt-1 h-6 w-6 shrink-0" /><span><b>Cho phép dùng micro để luyện nói.</b> Trình duyệt có thể gửi âm thanh tới hãng làm trình duyệt để nhận diện. TunMoon không lưu bản thu.</span></label>
      {saved && <p role="status" className="font-bold text-emerald-800">✓ {saved}</p>}
      <Err>{error}</Err>
      <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-4"><a href={`/api/students/${r.id}/export`} className="btn-soft px-4 text-sm">Tải dữ liệu của {r.name}</a><button onClick={() => box.current?.showModal()} className="btn px-4 text-sm text-rose-700 hover:bg-rose-50">Xóa hồ sơ</button></div>
      <dialog ref={box} className="m-auto max-w-md rounded-3xl p-6 shadow-2xl backdrop:bg-slate-900/50">
        <h3 className="text-xl font-black text-brand-dark">Xóa hồ sơ của {r.name}?</h3>
        <p className="mt-2 font-semibold text-slate-700">Toàn bộ sao, tiến độ và phụ kiện của {r.name} sẽ mất và không lấy lại được.</p>
        <div className="mt-5 grid grid-cols-2 gap-3"><button onClick={() => box.current?.close()} className="btn-soft px-3">Giữ lại</button><button disabled={busy} onClick={() => void run(async () => { await call(`/api/students/${r.id}`, "DELETE"); box.current?.close(); router.refresh(); })} className="btn bg-rose-700 px-3 text-white hover:bg-rose-800">Xóa hồ sơ</button></div>
      </dialog>
    </section>
  );
}
function DeleteAccount() {
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  return (
    <details className="rounded-3xl border border-slate-200 bg-white p-5"><summary className="font-bold text-slate-700">Xóa tài khoản</summary>
      <form onSubmit={(e) => { e.preventDefault(); const password = new FormData(e.currentTarget).get("password"); void run(async () => { await call("/api/auth/me", "DELETE", { password }); router.push("/"); router.refresh(); }); }} className="mt-4 max-w-md space-y-3">
        <p className="font-semibold text-slate-700">Xóa tài khoản và mọi dữ liệu của các con. Không lấy lại được.</p>
        <Field label="Nhập mật khẩu để xác nhận" name="password" type="password" autoComplete="current-password" /><Err>{error}</Err>
        <button disabled={busy} className="btn bg-rose-700 text-white hover:bg-rose-800">Xóa tài khoản</button>
      </form>
    </details>
  );
}
