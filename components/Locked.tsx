import Link from "next/link";
import type { Lock } from "@/lib/access";
import { Mascot } from "./Mascot";

export function Locked({ title, text, invite = true, children }: { title: string; text: string; invite?: boolean; children?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-lg space-y-4 text-center">
      <Mascot className="mx-auto h-44 w-44" />
      <h1 className="text-3xl font-black text-balance text-brand-dark">{title}</h1>
      <p className="text-lg font-semibold text-slate-600">{text}</p>
      {invite && <div className="grid gap-3 sm:grid-cols-2"><Link href="/dang-ky" className="btn-main">Tạo tài khoản miễn phí</Link><Link href="/dang-nhap" className="btn-soft">Đăng nhập</Link></div>}
      {children}
    </div>
  );
}

export function LockedUnit({ lock, grade, total, open, signedIn }: { lock: Exclude<Lock, null>; grade: number; total: number; open: { guest: number; account: number }; signedIn: boolean }) {
  const back = <Link href={`/lop/${grade}`} className="inline-flex min-h-11 items-center font-extrabold text-brand-primary underline">Xem các bài đang mở của lớp {grade}</Link>;
  const n = open.account;
  if (lock === "paused") return <Locked title="Bài này đang tạm khóa" text="Thầy cô đang chỉnh lại bài này. Bé học bài khác trước nhé!" invite={false}>{back}</Locked>;
  if (lock === "login") return <Locked title="Bài này cần tài khoản" text={`Khách học thử ${open.guest} bài lớp ${grade}. Có tài khoản miễn phí, bé học được ${n} bài lớp ${grade} và lưu được tiến độ.`}>{back}</Locked>;
  return <Locked title="Bài này chưa mở" text={signedIn ? `Hiện bé học được ${n} trên ${total} bài lớp ${grade}.` : `Hiện tài khoản miễn phí học được ${n} trên ${total} bài lớp ${grade}. Bài này chưa nằm trong số đó.`} invite={!signedIn}>{back}</Locked>;
}
