"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const TABS = [["/quan-tri", "Bài học"], ["/quan-tri/luot-truy-cap", "Lượt truy cập"], ["/quan-tri/tai-khoan", "Tài khoản"], ["/quan-tri/cau-hinh", "Cấu hình"]];
export function AdminTabs() {
  const path = usePathname();
  const other = TABS.slice(1).find(([h]) => path.startsWith(h))?.[0];
  return (
    <nav aria-label="Quản trị" className="flex flex-wrap gap-2">
      {TABS.map(([href, label]) => { const on = href === (other ?? "/quan-tri"); return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-full border-2 px-4 text-sm font-extrabold ${on ? "border-brand-primary bg-brand-primary text-white" : "border-sky-200 bg-white text-brand-dark hover:bg-sky-50"}`}>{label}</Link>; })}
    </nav>
  );
}
