import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/forms";
import { getSession } from "@/lib/auth";
export const metadata: Metadata = { title: "Đăng ký" };
export default async function Page() {
  if (await getSession()) redirect("/ho-so");
  return <div className="card mx-auto max-w-md space-y-5"><div><h1 className="text-2xl font-black text-brand-dark">Tạo tài khoản phụ huynh</h1><p className="mt-1 font-semibold text-slate-600">Miễn phí. Một tài khoản dùng cho nhiều bé trong nhà.</p></div><RegisterForm /></div>;
}
