import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EditUnit } from "@/components/quan-tri/EditUnit";
import { getSession } from "@/lib/auth";
import { getUnit } from "@/lib/content";
import { reviewOf } from "@/lib/review";
export const metadata: Metadata = { title: "Sửa bài" };
export default async function Page({ params }: { params: Promise<{ unit: string }> }) {
  const s = await getSession();
  if (!s || s.role === "parent") notFound();
  const id = (await params).unit;
  const r = await reviewOf(id); // đọc số phiên bản trước nội dung, để lưu nhầm bản cũ thì bị chặn
  const u = await getUnit(id, true);
  if (!u || !r) notFound();
  return (
    <>
      <Link href={`/quan-tri/${u.id}`} className="inline-flex min-h-11 items-center font-extrabold text-brand-primary">← Xem bài</Link>
      <h1 className="text-3xl font-black text-brand-dark">Sửa lớp {u.grade}, bài {u.number}</h1>
      {r.note && <p className="rounded-2xl border-2 border-rose-200 bg-rose-50 p-4 font-semibold text-rose-950"><b>Ghi chú trả lại:</b> <span className="whitespace-pre-wrap">{r.note}</span></p>}
      <EditUnit key={r.version} unit={u} version={r.version} live={u.status === "published" && r.access !== "locked"} />
    </>
  );
}
