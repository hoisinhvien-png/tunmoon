import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LevelsForm } from "@/components/quan-tri/forms";
import { getLevels } from "@/lib/access";
import { getSession } from "@/lib/auth";
export const metadata: Metadata = { title: "Cấu hình" };
export default async function Page() {
  if ((await getSession())?.role !== "admin") notFound();
  return <><h1 className="text-3xl font-black text-brand-dark">Cấu hình</h1><LevelsForm levels={await getLevels()} /><p className="max-w-xl font-medium text-slate-600">Muốn khóa hoặc mở riêng một bài, vào thẻ Bài học và chọn bài đó.</p></>;
}
