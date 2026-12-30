"use client";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { hasVietnamese, isBlocked, onBlocked, replay, speak, speakVi } from "../audio";

/** Khung chung của một hoạt động: nút thoát, thanh tiến độ, câu hướng dẫn có nút nghe tiếng Việt. */
export function Frame({ back, step, total, guide, children }: { back: string; step: number; total: number; guide: string; children: React.ReactNode }) {
  const [vi, setVi] = useState(false);
  useEffect(() => {
    const f = () => setVi(hasVietnamese());
    f();
    if (typeof speechSynthesis === "undefined") return;
    speechSynthesis.addEventListener?.("voiceschanged", f);
    return () => speechSynthesis.removeEventListener?.("voiceschanged", f);
  }, []);
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <Link href={back} aria-label="Thoát về bài học" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-xl font-black text-slate-600 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50">✕</Link>
        <div role="progressbar" aria-label="Tiến độ" aria-valuemin={0} aria-valuemax={total} aria-valuenow={step} className="h-4 flex-1 overflow-hidden rounded-full bg-sky-100">
          <div className="h-full rounded-full bg-linear-to-r from-brand-primary to-sky-500 transition-all duration-500" style={{ width: `${Math.max(4, (step / total) * 100)}%` }} />
        </div>
        <span className="text-sm font-extrabold tabular-nums text-slate-600">{Math.min(step + 1, total)}/{total}</span>
      </div>
      <div className="flex items-center justify-center gap-2 text-center">
        <h1 className="text-xl font-black text-balance text-brand-dark sm:text-2xl">{guide}</h1>
        {vi && <button onClick={() => void speakVi(guide)} aria-label="Nghe hướng dẫn tiếng Việt" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100 hover:bg-amber-200"><SpeakerSvg className="h-6 w-6 text-amber-800" /></button>}
      </div>
      <SoundOff />
      {children}
    </div>
  );
}

/** Hiện khi trình duyệt chặn tiếng: bé chạm một lần là nghe được. */
function SoundOff() {
  const off = useSyncExternalStore(onBlocked, isBlocked, () => false);
  if (!off) return null;
  return <button type="button" onClick={() => void replay()} className="flex min-h-14 w-full animate-pop items-center justify-center gap-3 rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 text-lg font-black text-amber-900"><SpeakerSvg />Chạm vào đây để bật tiếng</button>;
}

/** Thử loa ở đầu bài học, kèm cách sửa khi máy không ra tiếng. */
export function SoundTest() {
  const [s, setS] = useState<"" | "playing" | "done" | "fail">("");
  const test = async () => { setS("playing"); setS((await speak("Great job!", { unit: "chung" })) ? "done" : "fail"); };
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-sky-200 bg-white p-4 sm:flex-row sm:items-center">
      <button type="button" onClick={() => void test()} className="btn-soft shrink-0"><SpeakerSvg />{s === "playing" ? "Đang phát..." : "Thử loa"}</button>
      <p role="status" className="font-semibold text-slate-700">
        {s === "done" ? <>App vừa phát xong câu &ldquo;Great job!&rdquo;. Nếu bé không nghe thấy: tăng âm lượng, gạt nút im lặng trên iPhone, tắt tai nghe Bluetooth, hoặc bấm chuột phải vào thẻ trang và chọn bật tiếng.</>
          : s === "fail" ? <>Trình duyệt này không phát được tiếng. Bố mẹ mở trang bằng Chrome hoặc Safari, không mở trong Zalo hay Facebook.</>
          : "Bấm để kiểm tra bé có nghe được giọng đọc không."}
      </p>
    </div>
  );
}

export const SpeakerSvg = ({ className = "h-7 w-7" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" /><path d="M15.500 8.500a5 5 0 0 1 0 7M18.500 5.500a9 9 0 0 1 0 13" /></svg>
);

/** Nút nghe chuẩn và nghe chậm (con rùa). */
export function Listen({ text, unit, speaker, big = false, slow = true, name }: { text: string; unit: string; speaker?: string; big?: boolean; slow?: boolean; name?: string }) {
  const size = big ? "h-20 w-20" : "h-12 w-12";
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={() => void speak(text, { unit, speaker })} aria-label={name ?? `Nghe: ${text}`} className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-brand-primary text-white shadow-md transition hover:bg-brand-dark active:scale-95`}><SpeakerSvg className={big ? "h-10 w-10" : "h-6 w-6"} /></button>
      {slow && <button type="button" onClick={() => void speak(text, { unit, speaker, slow: true })} aria-label={name ? `${name} chậm` : `Nghe chậm: ${text}`} className={`flex ${big ? "h-14 w-14" : "h-12 w-12"} shrink-0 items-center justify-center rounded-full border-2 border-emerald-300 bg-emerald-50 transition hover:bg-emerald-100 active:scale-95`}><svg viewBox="0 0 32 32" className={big ? "h-9 w-9" : "h-7 w-7"} aria-hidden><use href="/hinh.svg#turtle" /></svg></button>}
    </span>
  );
}

/** Dòng phản hồi đúng / sai: có dấu và chữ, không chỉ dựa vào màu. */
export function Feedback({ state, children }: { state: "ok" | "retry" | "reveal"; children: React.ReactNode }) {
  const s = { ok: ["✓", "border-emerald-300 bg-emerald-50 text-emerald-900"], retry: ["↻", "border-amber-300 bg-amber-50 text-amber-900"], reveal: ["→", "border-sky-300 bg-sky-50 text-sky-900"] }[state];
  return <div role="status" className={`flex animate-pop items-center gap-3 rounded-2xl border-2 px-4 py-3 text-base font-bold ${s[1]}`}><span aria-hidden className="text-2xl font-black">{s[0]}</span><div>{children}</div></div>;
}
export type Mark = "idle" | "ok" | "bad" | "dim";
export const markClass: Record<Mark, string> = {
  idle: "border-sky-200 bg-white hover:border-brand-primary hover:bg-sky-50",
  ok: "border-emerald-500 bg-emerald-50 ring-4 ring-emerald-200",
  bad: "border-rose-400 bg-rose-50 opacity-70 animate-shake",
  dim: "border-slate-200 bg-white opacity-50",
};
export const Tick = ({ m }: { m: Mark }) => m === "ok" || m === "bad" ? <span aria-hidden className={`absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full text-sm font-black text-white ${m === "ok" ? "bg-emerald-600" : "bg-rose-500"}`}>{m === "ok" ? "✓" : "✕"}</span> : null;
