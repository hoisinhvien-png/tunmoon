import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FirstAdminForm } from "@/components/quan-tri/forms";
import { getSession } from "@/lib/auth";
import { canClaimAdmin } from "@/lib/first-admin";
export const metadata: Metadata = { title: "Kích hoạt quản trị", robots: { index: false } };
export default async function Page() {
  if (!(await canClaimAdmin())) notFound();
  const s = await getSession();
  return (
    <div className="card mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-black text-brand-dark">Kích hoạt quản trị viên đầu tiên</h1>
      {s ? <><p className="font-semibold text-slate-600">Tài khoản <b>{s.name}</b> sẽ thành quản trị viên.</p><FirstAdminForm /></>
        : <><p className="font-semibold text-slate-600">Hãy đăng nhập bằng tài khoản sẽ làm quản trị viên, rồi mở lại trang này.</p><Link href="/dang-nhap" className="btn-main w-full">Đăng nhập</Link></>}
    </div>
  );
}
