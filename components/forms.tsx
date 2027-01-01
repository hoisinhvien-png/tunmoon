"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Student } from "@/lib/types";
import { call } from "./client";
import { Mascot } from "./Mascot";

export function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (f: () => Promise<void>) => {
    setBusy(true); setError("");
    try { await f(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  return { busy, error, run };
}
export const Err = ({ children }: { children: string }) => children ? <p role="alert" className="rounded-xl border-2 border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-900">{children}</p> : null;
export function Field({ label, hint, ...p }: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className="block space-y-1.5"><span className="block text-sm font-extrabold text-slate-700">{label}</span><input required {...p} className="field" />{hint && <span className="block text-sm font-medium text-slate-600">{hint}</span>}</label>;
}
const data = (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; };
export const pinProps = { inputMode: "numeric", pattern: "\\d{4}", maxLength: 4, minLength: 4, autoComplete: "off", type: "password", title: "4 chữ số" } as const;

export function LoginForm() {
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  return (
    <form onSubmit={(e) => { const d = data(e); void run(async () => { const r = await call<{ role: string }>("/api/auth/login", "POST", d); router.push(r.role === "parent" ? "/ho-so" : "/quan-tri"); router.refresh(); }); }} className="space-y-4">
      <Field label="Email hoặc số điện thoại" name="contact" autoComplete="username" />
      <Field label="Mật khẩu" name="password" type="password" autoComplete="current-password" />
      <Err>{error}</Err>
      <button disabled={busy} className="btn-main w-full">{busy ? "Đang đăng nhập..." : "Đăng nhập"}</button>
      <p className="text-center font-semibold text-slate-600">Chưa có tài khoản? <Link href="/dang-ky" className="font-extrabold text-brand-primary underline">Đăng ký miễn phí</Link></p>
    </form>
  );
}
export function RegisterForm() {
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  return (
    <form onSubmit={(e) => { const d = data(e); void run(async () => { await call("/api/auth/register", "POST", d); router.push("/ho-so"); router.refresh(); }); }} className="space-y-4">
      <Field label="Họ tên phụ huynh" name="name" autoComplete="name" maxLength={100} />
      <Field label="Email hoặc số điện thoại" name="contact" autoComplete="username" />
      <Field label="Mật khẩu" name="password" type="password" autoComplete="new-password" minLength={8} hint="Từ 8 ký tự trở lên." />
      <Field label="Mã PIN phụ huynh" name="pin" {...pinProps} hint="4 chữ số để mở Góc Phụ huynh. Đừng cho bé biết mã này." />
      <Err>{error}</Err>
      <button disabled={busy} className="btn-main w-full">{busy ? "Đang tạo..." : "Tạo tài khoản"}</button>
      <p className="text-center font-semibold text-slate-600">Đã có tài khoản? <Link href="/dang-nhap" className="font-extrabold text-brand-primary underline">Đăng nhập</Link></p>
    </form>
  );
}

export function NewStudent({ first }: { first: boolean }) {
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  return (
    <form onSubmit={(e) => { const d = data(e); void run(async () => { await call("/api/students", "POST", { name: d.name, grade: Number(d.grade), consentLearning: d.learning === "on", consentVoice: d.voice === "on" }); router.push("/"); router.refresh(); }); }} className="card space-y-5">
      <h2 className="text-2xl font-black text-brand-dark">{first ? "Tạo hồ sơ cho bé" : "Thêm hồ sơ"}</h2>
      <Field label="Tên gọi của bé" name="name" maxLength={50} autoComplete="off" hint="Nên dùng tên ở nhà, không cần họ tên đầy đủ." />
      <label className="block space-y-1.5"><span className="block text-sm font-extrabold text-slate-700">Lớp</span><select name="grade" defaultValue="1" className="field">{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>Lớp {n}</option>)}</select></label>
      <fieldset className="space-y-3 rounded-2xl bg-slate-50 p-4">
        <legend className="float-left mb-2 w-full font-black text-brand-dark">Phụ huynh đồng ý</legend>
        <label className="clear-both flex items-start gap-3 font-semibold"><input type="checkbox" name="learning" required className="mt-1 h-6 w-6 shrink-0" /><span><b>Lưu tiến độ học của bé</b> (bắt buộc): tên gọi, lớp, kết quả bài làm, thời gian học.</span></label>
        <label className="flex items-start gap-3 font-semibold"><input type="checkbox" name="voice" className="mt-1 h-6 w-6 shrink-0" /><span><b>Dùng micro để luyện nói</b> (tùy chọn): trình duyệt nhận diện giọng nói và có thể gửi âm thanh tới hãng làm trình duyệt để xử lý. TunMoon không lưu bản thu, chỉ lưu đạt hay chưa đạt.</span></label>
        <p className="text-sm text-slate-600">Xem <Link href="/quyen-rieng-tu" className="font-bold text-brand-primary underline">Quyền riêng tư</Link>. Có thể đổi ý bất cứ lúc nào trong Góc Phụ huynh.</p>
      </fieldset>
      <Err>{error}</Err>
      <button disabled={busy} className="btn-main w-full">{busy ? "Đang tạo..." : "Tạo hồ sơ và bắt đầu học"}</button>
    </form>
  );
}
export function PickStudent({ list }: { list: Student[] }) {
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  return (
    <div className="space-y-4">
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {list.map((s) => <li key={s.id}><button disabled={busy} onClick={() => void run(async () => { await call("/api/students/select", "POST", { id: s.id }); router.push("/"); router.refresh(); })} className="card flex w-full flex-col items-center gap-2 transition hover:-translate-y-1 hover:shadow-card-hover"><Mascot outfit={s.outfit} className="h-28 w-28" /><span className="max-w-full truncate text-xl font-black text-brand-dark">{s.name}</span><span className="font-bold text-slate-600">Lớp {s.grade}</span></button></li>)}
      </ul>
      <Err>{error}</Err>
    </div>
  );
}
export function PinGate() {
  const router = useRouter();
  const [forgot, setForgot] = useState(false);
  const { busy, error, run } = useSubmit();
  return (
    <div className="card mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-black text-brand-dark">Góc Phụ huynh</h1>
      <p className="font-semibold text-slate-600">{forgot ? "Nhập mật khẩu tài khoản để đặt mã PIN mới." : "Nhập mã PIN gồm 4 chữ số để mở."}</p>
      <form key={String(forgot)} onSubmit={(e) => { const d = data(e); void run(async () => { await call("/api/parent/unlock", forgot ? "PUT" : "POST", d); router.refresh(); }); }} className="space-y-4">
        {forgot && <Field label="Mật khẩu tài khoản" name="password" type="password" autoComplete="current-password" />}
        <Field label={forgot ? "Mã PIN mới" : "Mã PIN"} name="pin" {...pinProps} />
        <Err>{error}</Err>
        <button disabled={busy} className="btn-main w-full">{forgot ? "Đặt mã mới" : "Mở"}</button>
      </form>
      <button onClick={() => setForgot(!forgot)} className="min-h-11 w-full font-bold text-brand-primary underline">{forgot ? "Quay lại nhập PIN" : "Quên mã PIN?"}</button>
    </div>
  );
}
