import Link from "next/link";
import { Mascot } from "./Mascot";
export function Locked({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto max-w-lg space-y-4 text-center">
      <Mascot className="mx-auto h-44 w-44" />
      <h1 className="text-3xl font-black text-balance text-brand-dark">{title}</h1>
      <p className="text-lg font-semibold text-slate-600">{text}</p>
      <div className="grid gap-3 sm:grid-cols-2"><Link href="/dang-ky" className="btn-main">Tạo tài khoản miễn phí</Link><Link href="/dang-nhap" className="btn-soft">Đăng nhập</Link></div>
    </div>
  );
}
