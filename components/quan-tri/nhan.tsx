import type { Access } from "@/lib/types";
const STATE = { new: ["Chưa duyệt", "bg-amber-100 text-amber-900"], edited: ["Đã sửa, chờ duyệt", "bg-amber-100 text-amber-900"], returned: ["Trả lại, cần sửa", "bg-rose-100 text-rose-900"], approved: ["Đã duyệt", "bg-sky-100 text-sky-900"] };
const ACCESS: Record<Access, [string, string] | null> = { auto: null, locked: ["Admin đang khóa", "bg-rose-100 text-rose-900"], account: ["Mở cho tài khoản", "bg-violet-100 text-violet-900"], all: ["Mở cho mọi người", "bg-violet-100 text-violet-900"] };
const Tag = ({ t }: { t: string[] }) => <span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${t[1]}`}>{t[0]}</span>;
export function Tags({ status, state, access }: { status: string; state: keyof typeof STATE; access: Access }) {
  return <span className="flex flex-wrap gap-2"><Tag t={status === "published" ? ["Đang phát hành", "bg-emerald-100 text-emerald-900"] : ["Đang ẩn", "bg-slate-100 text-slate-700"]} /><Tag t={STATE[state]} />{ACCESS[access] && <Tag t={ACCESS[access]} />}</span>;
}
