"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="card mx-auto max-w-lg space-y-4 text-center"><h1 className="text-2xl font-black text-brand-dark">TunMoon đang gặp trục trặc</h1><p className="font-semibold text-slate-600">Vui lòng thử lại sau ít phút.</p><button onClick={reset} className="btn-main">Thử lại</button></div>;
}
