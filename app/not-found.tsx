import Link from "next/link";
import { Mascot } from "@/components/Mascot";
export default function NotFound() {
  return <div className="mx-auto max-w-lg space-y-4 text-center"><Mascot sleeping className="mx-auto h-44 w-44" /><h1 className="text-3xl font-black text-brand-dark">Không tìm thấy trang này</h1><Link href="/" className="btn-main">Về trang chủ</Link></div>;
}
