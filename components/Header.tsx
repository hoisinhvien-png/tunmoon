"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { Student } from "@/lib/types";
import { call, useGuest } from "./client";
import { Icon } from "./Pic";

export function Header({ account, student }: { account: { name: string; role: string } | null; student: Student | null }) {
  const path = usePathname();
  const router = useRouter();
  const guest = useGuest();
  const [open, setOpen] = useState(false);
  const stars = student ? student.stars : guest.stars;
  const streak = student ? student.streak : guest.streak;
  const nav = [
    ["/", "Trang chủ"], [`/lop/${student?.grade ?? 1}`, "Bài học"], ["/so-tay", "Sổ tay"], ["/cua-hang", "Cửa hàng Sao"], ["/phu-huynh", "Góc Phụ huynh"],
    ...(account && account.role !== "parent" ? [["/quan-tri", account.role === "admin" ? "Quản trị" : "Duyệt bài"]] : []),
  ];
  const showNumbers = !account || student;
  const logout = async () => { await call("/api/auth/logout", "POST").catch(() => {}); setOpen(false); router.push("/"); router.refresh(); };

  const auth = account ? (
    <>
      <Link href="/ho-so" onClick={() => setOpen(false)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-50 px-3 text-sm font-extrabold text-brand-dark hover:bg-sky-100">
        <Icon name="ui-backpack" className="h-6 w-6" /><span className="max-w-28 truncate">{student?.name ?? "Chọn bé"}</span>
      </Link>
      <button onClick={logout} className="min-h-11 rounded-xl px-3 text-sm font-bold text-slate-600 hover:bg-slate-100">Đăng xuất</button>
    </>
  ) : (
    <>
      <Link href="/dang-nhap" onClick={() => setOpen(false)} className="inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-sm font-extrabold text-brand-primary hover:bg-sky-50">Đăng nhập</Link>
      <Link href="/dang-ky" onClick={() => setOpen(false)} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-primary px-4 text-sm font-extrabold text-white hover:bg-brand-dark">Đăng ký</Link>
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-sky-100 bg-white/95 shadow-sm backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 md:h-20 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="TunMoon English, về trang chủ">
          <HtEdu />
          <span className="hidden text-xl font-black tracking-tight whitespace-nowrap text-brand-dark sm:inline">TunMoon <span className="text-brand-sky">English</span></span>
        </Link>
        <nav className="hidden items-center gap-1 xl:flex" aria-label="Điều hướng chính">
          {nav.map(([href, label]) => {
            const on = href === "/" ? path === "/" : path.startsWith(href) || (label === "Bài học" && path.startsWith("/hoc"));
            return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`rounded-xl px-3 py-2 text-sm font-bold whitespace-nowrap transition ${on ? "bg-sky-50 text-brand-primary" : "text-slate-600 hover:bg-sky-50 hover:text-brand-primary"}`}>{label}</Link>;
          })}
        </nav>
        <div className="flex items-center gap-2">
          {showNumbers && (
            <>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-extrabold whitespace-nowrap text-amber-800" title="Số sao của bé"><Icon name="ui-star" className="h-4 w-4" />{stars}<span className="hidden sm:inline"> Sao</span></span>
              <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-extrabold whitespace-nowrap text-orange-800" title="Số ngày học liên tiếp"><Icon name="ui-fire" className="h-4 w-4" />{streak}<span className="hidden sm:inline"> Ngày</span></span>
            </>
          )}
          <div className="hidden items-center gap-1 md:flex">{auth}</div>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Đóng menu" : "Mở menu"} className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-brand-dark xl:hidden">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" viewBox="0 0 24 24"><path d={open ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} /></svg>
          </button>
        </div>
      </div>
      {open && (
        <div className="space-y-3 border-t border-sky-100 bg-white px-4 pt-3 pb-5 shadow-lg xl:hidden">
          <nav className="grid grid-cols-2 gap-2" aria-label="Điều hướng">
            {nav.map(([href, label]) => <Link key={href} href={href} onClick={() => setOpen(false)} className="flex min-h-12 items-center justify-center rounded-xl bg-slate-50 px-3 text-center text-sm font-bold text-slate-700 hover:bg-sky-50">{label}</Link>)}
          </nav>
          <div className="grid grid-cols-2 gap-2 md:hidden">{auth}</div>
        </div>
      )}
    </header>
  );
}

function HtEdu() {
  return (
    <span className="relative flex items-center gap-2 overflow-hidden rounded-xl border-2 border-sky-400 bg-linear-to-r from-[#00225e] via-[#003380] to-[#0044a8] px-2.5 py-1.5 shadow-md">
      <svg className="absolute top-0 right-0 h-full w-16 opacity-60" viewBox="0 0 80 44" fill="none" aria-hidden><path d="M10 8H42L50 16H70M22 14H38L44 20H62M35 28H54L60 34H74" stroke="#38bdf8" strokeWidth="1.1" /><g fill="#38bdf8"><circle cx="70" cy="16" r="2" /><circle cx="62" cy="20" r="1.8" /><circle cx="74" cy="34" r="2" /></g></svg>
      <svg className="relative h-7 w-7 shrink-0 sm:h-8 sm:w-8" viewBox="0 0 64 64" fill="none" aria-hidden>
        <path d="M32 10L6 22L32 34L58 22L32 10Z" fill="#fff" /><path d="M18 27.5V36C18 39.5 24.3 43 32 43C39.7 43 46 39.5 46 36V27.5L32 34L18 27.5Z" fill="#38bdf8" />
        <path d="M54 24V37" stroke="#e0f2fe" strokeWidth="2.5" strokeLinecap="round" /><circle cx="54" cy="39" r="2.5" fill="#38bdf8" />
        <path d="M10 46C18 42 26 44 32 49C38 44 46 42 54 46V54C46 50 38 52 32 57C26 52 18 50 10 54V46Z" fill="#fff" /><path d="M32 49V57" stroke="#003380" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className="relative leading-none">
        <span className="block text-sm font-black tracking-tight text-white italic sm:text-base">HT-<span className="text-sky-300">Edu</span></span>
        <span className="mt-0.5 block text-[9px] font-bold whitespace-nowrap text-sky-100">Giáo dục 4.0</span>
      </span>
    </span>
  );
}
