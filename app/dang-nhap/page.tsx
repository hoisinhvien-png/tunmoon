import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/forms";
import { getSession } from "@/lib/auth";
export const metadata: Metadata = { title: "Đăng nhập" };
export default async function Page() {
  if (await getSession()) redirect("/ho-so");
  return <div className="card mx-auto max-w-md space-y-5"><div><h1 className="text-2xl font-black text-brand-dark">Chào mừng đến TunMoon!</h1><p className="mt-1 font-semibold text-slate-600">Phụ huynh đăng nhập, rồi bé chọn hồ sơ của mình.</p></div><LoginForm /></div>;
}
