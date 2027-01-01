import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AccountActions } from "@/components/quan-tri/forms";
import { getSession } from "@/lib/auth";
import { q } from "@/lib/db";
export const metadata: Metadata = { title: "Tài khoản" };
const SIZE = 30;
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await getSession();
  if (s?.role !== "admin") notFound();
  const p = await searchParams;
  const find = typeof p.tim === "string" ? p.tim.trim().slice(0, 100) : "";
  const page = Math.min(100000, Math.max(1, Math.floor(Number(p.trang)) || 1));
  // Chỉ lấy phần cần để quản lý: không lấy tên hay kết quả của bé
  const rows = await q(
    `SELECT a.id, a.full_name AS name, coalesce(a.email, a.phone) AS contact, a.role, a.locked_at IS NOT NULL AS locked,
       to_char(a.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY') AS created, to_char(a.last_login_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY HH24:MI') AS login,
       (SELECT count(*)::int FROM student_profiles k WHERE k.parent_id = a.id) AS kids, count(*) OVER ()::int AS total
     FROM accounts a WHERE a.deleted_at IS NULL AND ($1 = '' OR position(lower($1) IN lower(concat_ws(' ', a.full_name, a.email, a.phone))) > 0)
     ORDER BY a.role = 'parent', a.created_at DESC, a.id DESC LIMIT ${SIZE} OFFSET $2`, [find, (page - 1) * SIZE]);
  const total = rows[0]?.total ?? 0;
  const link = (n: number) => `/quan-tri/tai-khoan?${new URLSearchParams({ ...(find && { tim: find }), trang: String(n) })}`;
  return (
    <>
      <h1 className="text-3xl font-black text-brand-dark">Tài khoản</h1>
      <form className="flex max-w-xl gap-3"><input name="tim" defaultValue={find} aria-label="Tìm tài khoản" placeholder="Tìm theo tên, email hoặc số điện thoại" className="field" /><button className="btn-soft shrink-0">Tìm</button></form>
      <p className="font-semibold text-slate-600">{rows.length ? `${total} tài khoản` : "Không có tài khoản nào khớp."}</p>
      <ul className="space-y-3">
        {rows.map((a) => (
          <li key={a.id} className="card flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0"><p className="text-lg font-black break-words text-brand-dark">{a.name} {a.locked && <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-extrabold text-rose-900">Đang khóa</span>}</p><p className="font-semibold break-all text-slate-700">{a.contact}</p><p className="text-sm font-medium text-slate-600">Tạo ngày {a.created} · {a.kids} hồ sơ bé · {a.login ? `Đăng nhập gần nhất ${a.login}` : "Chưa ghi nhận lần đăng nhập nào"}</p></div>
            <AccountActions key={`${a.role}-${a.locked}`} id={a.id} name={a.name} role={a.role} locked={a.locked} self={a.id === s.accountId} />
          </li>
        ))}
      </ul>
      {(page > 1 || total > page * SIZE) && <nav aria-label="Trang" className="flex gap-3">{page > 1 && <Link href={link(page - 1)} className="btn-soft">← Trang trước</Link>}{total > page * SIZE && <Link href={link(page + 1)} className="btn-soft">Trang sau →</Link>}</nav>}
    </>
  );
}
