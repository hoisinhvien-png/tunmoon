import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { NewStudent, PickStudent } from "@/components/forms";
import { getSession, listStudents } from "@/lib/auth";
export const metadata: Metadata = { title: "Hồ sơ của bé" };
export default async function Page() {
  const s = await getSession();
  if (!s) redirect("/dang-nhap");
  const list = await listStudents(s.accountId);
  if (!list.length) return <div className="mx-auto max-w-xl"><h1 className="sr-only">Hồ sơ của bé</h1><NewStudent first /></div>;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-center text-3xl font-black text-brand-dark">Ai đang học thế?</h1>
      <PickStudent list={list} />
      <p className="text-center"><Link href="/phu-huynh" className="inline-flex min-h-11 items-center font-extrabold text-brand-primary underline">Thêm hoặc sửa hồ sơ trong Góc Phụ huynh</Link></p>
    </div>
  );
}
