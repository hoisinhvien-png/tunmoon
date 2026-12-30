import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Locked } from "@/components/Locked";
import { Mascot } from "@/components/Mascot";
import { Pic } from "@/components/Pic";
import { getSession, getStudent } from "@/lib/auth";
import { notebook } from "@/lib/progress";
export const metadata: Metadata = { title: "Sổ tay từ khó" };
export default async function Page() {
  const [session, s] = await Promise.all([getSession(), getStudent()]);
  if (!session) return <Locked title="Sổ tay từ khó" text="Khi có tài khoản, những từ bé làm sai sẽ tự vào sổ tay và được nhắc ôn đúng lúc." />;
  if (!s) redirect("/ho-so");
  const all = await notebook(s.id);
  const hard = all.filter((w) => w.status === "review");
  const due = all.filter((w) => w.due).slice(0, 10);
  const known = all.filter((w) => w.status === "mastered").length;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3"><h1 className="text-3xl font-black text-brand-dark">Sổ tay của {s.name}</h1><p className="font-bold text-slate-600">Đã gặp {all.length} từ, đã thuộc {known} từ</p></div>
      <section className="flex flex-col items-center gap-4 rounded-3xl border border-sky-200 bg-linear-to-br from-sky-100 to-indigo-100 p-6 text-center shadow-card sm:flex-row sm:text-left">
        <Mascot outfit={s.outfit} className="h-32 w-32 shrink-0" />
        <div className="flex-1"><h2 className="text-2xl font-black text-brand-dark">{due.length ? `Hôm nay có ${due.length} từ cần ôn` : "Hôm nay chưa có từ nào đến hạn"}</h2><p className="font-semibold text-slate-600">{due.length ? "Ôn đúng ngày thì nhớ rất lâu đấy!" : "Bé học bài mới nhé, TunMoon sẽ nhắc khi đến lúc ôn."}</p></div>
        {due.length ? <Link href="/hoc/on-tap" className="btn-main">Ôn ngay</Link> : <Link href={`/lop/${s.grade}`} className="btn-main">Chọn bài học</Link>}
      </section>
      <section><h2 className="mb-3 text-xl font-black text-brand-dark">Từ khó ({hard.length})</h2>
        {hard.length ? <ul className="grid gap-3 sm:grid-cols-2">{hard.map((w) => <li key={w.id}><Link href={`/hoc/${w.unit}/tu-moi`} className="flex items-center gap-4 rounded-2xl border border-rose-100 bg-white p-3 shadow-sm hover:bg-rose-50"><Pic src={w.image} className="h-14 w-14" /><span className="flex-1"><span lang="en" className="block text-xl font-black text-brand-dark">{w.word}</span><span className="font-semibold text-slate-600">{w.meaning}</span></span><span className="text-sm font-bold text-slate-600">{w.due ? "Ôn hôm nay" : "Ôn từ mai"}</span></Link></li>)}</ul>
          : <p className="card font-semibold text-slate-600">Chưa có từ khó nào. Từ bé làm sai hoặc chọn &ldquo;Cần ôn lại&rdquo; sẽ nằm ở đây.</p>}
      </section>
    </div>
  );
}
