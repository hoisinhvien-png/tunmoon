import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Listen } from "@/components/hoc/ui";
import { Pic } from "@/components/Pic";
import { ReviewButtons } from "@/components/quan-tri/ReviewButtons";
import { getSession } from "@/lib/auth";
import { getUnit } from "@/lib/content";
import { reviewOf } from "@/lib/review";
import { Tags } from "@/components/quan-tri/nhan";
export const metadata: Metadata = { title: "Xem và duyệt bài" };
export default async function Page({ params }: { params: Promise<{ unit: string }> }) {
  const s = await getSession();
  if (!s || s.role === "parent") notFound();
  const id = (await params).unit;
  const r = await reviewOf(id); // đọc số phiên bản trước nội dung
  const u = await getUnit(id, true);
  if (!u || !r) notFound();
  const h = "mb-3 text-xl font-black text-brand-dark";
  return (
    <div className="space-y-5">
      <Link href="/quan-tri" className="inline-flex min-h-11 items-center font-extrabold text-brand-primary">← Danh sách bài</Link>
      <header className="card space-y-3"><h1 className="text-3xl font-black text-brand-dark">Lớp {u.grade}, bài {u.number}: <span lang="en">{u.title}</span></h1><p className="font-semibold text-slate-600">{u.titleVi}. Khung bài: {u.bookRef ?? "bài bổ sung"}. Nội dung tự soạn.</p><Tags status={u.status} state={r.state} access={r.access} />
        {r.note && <p className="rounded-2xl border-2 border-rose-200 bg-rose-50 p-4 font-semibold text-rose-950"><b>Ghi chú trả lại{r.returnedBy && ` của ${r.returnedBy}`}{r.returnedAt && `, ${r.returnedAt}`}:</b> <span className="whitespace-pre-wrap">{r.note}</span></p>}
        <p className="text-sm font-semibold text-slate-600">{r.editedAt ? `Sửa lần cuối ${r.editedAt}${r.editedBy ? `, ${r.editedBy}` : ""}. ` : ""}{r.reviewedAt ? `Duyệt ${r.reviewedAt}${r.reviewedBy ? `, ${r.reviewedBy}` : ""}.` : ""}</p>
        <ReviewButtons id={u.id} version={r.version} published={u.status === "published"} approved={r.state === "approved"} access={r.access} admin={s.role === "admin"} /></header>
      <section className="card"><h2 className={h}>Từ vựng</h2><ul className="grid gap-3 lg:grid-cols-2">{u.vocab.map((v) => <li key={v.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3"><Pic src={v.image} emoji={v.emoji} className="h-16 w-16 shrink-0" /><div className="flex-1"><p><b lang="en" className="text-lg">{v.word}</b> {v.ipa} · {v.meaning}</p><p lang="en" className="font-semibold">{v.example}</p><p className="text-slate-600">{v.exampleVi}</p></div><Listen text={v.word} unit={u.id} slow={false} /></li>)}</ul></section>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card"><h2 className={h}>Mẫu câu và hội thoại</h2><ul className="space-y-2">{u.patterns.map((p) => <li key={p.en}><b lang="en">{p.en}</b> {p.vi}</li>)}</ul><hr className="my-3 border-slate-100" /><ul className="space-y-2">{u.dialogue.map((d, i) => <li key={i} className="flex items-center justify-between gap-3"><span><b>{d.speaker}:</b> <span lang="en">{d.en}</span> <span className="text-slate-600">{d.vi}</span></span><Listen text={d.en} speaker={d.speaker} unit={u.id} slow={false} /></li>)}</ul></section>
        <section className="card"><h2 className={h}>Âm và vần điệu</h2>{u.phonics ? <><p><b lang="en">{u.phonics.letter}</b> {u.phonics.sound}: {u.phonics.tipVi}</p><ul className="mt-3 space-y-2">{u.chant.map((c, i) => <li key={i} className="flex items-center justify-between gap-3"><span><b lang="en">{c.en}</b> <span className="text-slate-600">{c.vi}</span></span><Listen text={c.en} unit={u.id} slow={false} /></li>)}</ul></> : <p className="text-slate-600">Chưa soạn.</p>}</section>
      </div>
      <section className="card"><h2 className={h}>Bài tập ({u.exercises.length})</h2><ol className="list-decimal space-y-2 pl-6">{u.exercises.map((e) => <li key={e.id}><span className="text-slate-600">{e.prompt}</span> <b lang="en">{e.payload.text ?? e.payload.audioText ?? e.payload.hintVi}</b> {e.payload.options && <>[{e.payload.options.join(" / ")}] </>}{e.payload.answer && <span className="font-bold text-emerald-800">Đáp án: {e.payload.answer}</span>}{e.payload.pairs?.map((p) => `${p.left} = ${p.right}`).join("; ")}</li>)}</ol></section>
      <section className="card"><h2 className={h}>Hoạt động và giá trị</h2><p>{u.activity}</p><p className="mt-2"><b lang="en">{u.valueEn}</b> {u.valueVi}</p></section>
    </div>
  );
}
