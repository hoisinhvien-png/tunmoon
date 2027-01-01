"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { EditBody } from "@/lib/review";
import type { Unit } from "@/lib/types";
import { call } from "../client";
import { Err, useSubmit } from "../forms";

type Form = Omit<EditBody, "version" | "approve">;
const TYPES: Record<string, string> = { listen_choose: "Nghe và chọn", choose_meaning: "Chọn nghĩa", fill_blank: "Điền từ" };

function In({ label, value, set, max, en, area }: { label: string; value: string; set: (v: string) => void; max: number; en?: boolean; area?: boolean }) {
  const p = { value, maxLength: max, lang: en ? "en" : undefined, spellCheck: en, className: "field", onChange: (e: { target: { value: string } }) => set(e.target.value) };
  return <label className="block space-y-1"><span className="block text-sm font-extrabold text-slate-700">{label}</span>{area ? <textarea rows={2} required {...p} /> : <input required={label !== "Phiên âm"} {...p} />}</label>;
}
const Box = ({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) => <section className="card space-y-4"><div><h2 className="text-xl font-black text-brand-dark">{title}</h2>{note && <p className="font-medium text-slate-600">{note}</p>}</div>{children}</section>;

export function EditUnit({ unit: u, version, live }: { unit: Unit; version: number; live: boolean }) {
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  const [dirty, setDirty] = useState(false);
  const [f, setF] = useState<Form>(() => ({
    title: u.title, titleVi: u.titleVi, activity: u.activity, valueEn: u.valueEn, valueVi: u.valueVi,
    phonics: u.phonics && { letter: u.phonics.letter, sound: u.phonics.sound, tipVi: u.phonics.tipVi }, chant: u.chant,
    vocab: u.vocab.map((v) => ({ id: v.id, word: v.word, ipa: v.ipa ?? "", meaning: v.meaning, example: v.example, exampleVi: v.exampleVi })),
    patterns: u.patterns, dialogue: u.dialogue, wrong: {},
    replies: u.exercises.filter((e) => e.type === "choose_reply").map((e) => ({ id: e.id, text: e.payload.text!, options: e.payload.options!, answer: e.payload.options!.indexOf(e.payload.answer!) })),
  }));
  useEffect(() => {
    if (!dirty) return;
    const stop = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", stop);
    return () => window.removeEventListener("beforeunload", stop);
  }, [dirty]);
  const put = (x: Partial<Form>) => { setDirty(true); setF((o) => ({ ...o, ...x })); };
  const at = <T,>(list: T[], i: number, x: Partial<T>) => list.map((o, k) => (k === i ? { ...o, ...x } : o));
  // Đáp án sai hiện tại của câu hỏi, tính theo id của từ
  const wrongOf = (e: Unit["exercises"][number]) => f.wrong[e.id] ?? e.payload.options!.filter((o) => o !== e.payload.answer).map((o) => u.vocab.find((v) => (e.type === "choose_meaning" ? v.meaning : v.word) === o)?.id ?? "");
  const save = (approve: boolean) => void run(async () => {
    await call(`/api/admin/units/${u.id}`, "PUT", { ...f, version, approve });
    setDirty(false);
    router.push(`/quan-tri/${u.id}`);
    router.refresh();
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); save((e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "duyet"); }} className="space-y-5">
      <p className="rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 font-semibold text-sky-950">{live ? "Bài đang phát hành nên các bé thấy bản sửa ngay khi bạn lưu. " : ""}Câu tiếng Anh vừa đổi chưa có giọng đọc thu sẵn, app sẽ đọc bằng giọng của thiết bị.</p>
      <Box title="Tên bài"><div className="grid gap-3 md:grid-cols-2"><In label="Tiếng Anh" en max={150} value={f.title} set={(v) => put({ title: v })} /><In label="Tiếng Việt" max={150} value={f.titleVi} set={(v) => put({ titleVi: v })} /></div></Box>
      <Box title="Từ vựng" note="Khi sửa từ, nghĩa hoặc câu ví dụ, các bài tập của từ đó tự đổi theo. Câu ví dụ phải chứa đúng từ đang học.">
        <ul className="space-y-4">{f.vocab.map((v, i) => { const set = (x: Partial<typeof v>) => put({ vocab: at(f.vocab, i, x) }); return (
          <li key={v.id} className="grid gap-3 rounded-2xl bg-slate-50 p-3 md:grid-cols-3">
            <In label={`Từ ${i + 1}`} en max={100} value={v.word} set={(x) => set({ word: x })} /><In label="Phiên âm" max={100} value={v.ipa} set={(x) => set({ ipa: x })} /><In label="Nghĩa" max={150} value={v.meaning} set={(x) => set({ meaning: x })} />
            <div className="grid gap-3 md:col-span-3 md:grid-cols-2"><In label="Câu ví dụ" en max={255} value={v.example} set={(x) => set({ example: x })} /><In label="Nghĩa câu ví dụ" max={255} value={v.exampleVi} set={(x) => set({ exampleVi: x })} /></div>
          </li>); })}</ul>
      </Box>
      <Box title="Mẫu câu">{f.patterns.map((p, i) => <div key={i} className="grid gap-3 md:grid-cols-2"><In label={`Mẫu câu ${i + 1}`} en max={255} value={p.en} set={(v) => put({ patterns: at(f.patterns, i, { en: v }) })} /><In label="Nghĩa" max={255} value={p.vi} set={(v) => put({ patterns: at(f.patterns, i, { vi: v }) })} /></div>)}</Box>
      <Box title="Hội thoại">{f.dialogue.map((d, i) => { const set = (x: Partial<typeof d>) => put({ dialogue: at(f.dialogue, i, x) }); return <div key={i} className="grid gap-3 md:grid-cols-[9rem_1fr_1fr]"><In label="Người nói" max={50} value={d.speaker} set={(v) => set({ speaker: v })} /><In label={`Câu ${i + 1}`} en max={500} value={d.en} set={(v) => set({ en: v })} /><In label="Nghĩa" max={500} value={d.vi} set={(v) => set({ vi: v })} /></div>; })}</Box>
      {f.phonics && <Box title="Âm và vần điệu">
        <div className="grid gap-3 md:grid-cols-[8rem_8rem_1fr]"><In label="Chữ cái" en max={50} value={f.phonics.letter} set={(v) => put({ phonics: { ...f.phonics!, letter: v } })} /><In label="Âm" max={50} value={f.phonics.sound} set={(v) => put({ phonics: { ...f.phonics!, sound: v } })} /><In label="Mẹo phát âm" max={300} value={f.phonics.tipVi} set={(v) => put({ phonics: { ...f.phonics!, tipVi: v } })} /></div>
        {f.chant.map((c, i) => <div key={i} className="grid gap-3 md:grid-cols-2"><In label={`Câu vần ${i + 1}`} en max={255} value={c.en} set={(v) => put({ chant: at(f.chant, i, { en: v }) })} /><In label="Nghĩa" max={255} value={c.vi} set={(v) => put({ chant: at(f.chant, i, { vi: v }) })} /></div>)}
      </Box>}
      {f.replies.length > 0 && <Box title="Bài chọn câu trả lời" note="Đánh dấu câu trả lời đúng.">{f.replies.map((r, i) => { const set = (x: Partial<typeof r>) => put({ replies: at(f.replies, i, x) }); return (
        <fieldset key={r.id} className="space-y-3 rounded-2xl bg-slate-50 p-3"><In label="Câu hỏi" en max={255} value={r.text} set={(v) => set({ text: v })} />
          {r.options.map((o, k) => <div key={k} className="flex items-end gap-3"><input type="radio" name={r.id} checked={r.answer === k} onChange={() => set({ answer: k })} aria-label={`Câu ${k + 1} là đáp án đúng`} className="mb-3 h-6 w-6 shrink-0" /><div className="flex-1"><In label={`Trả lời ${k + 1}`} en max={255} value={o} set={(v) => set({ options: r.options.map((y, z) => (z === k ? v : y)) })} /></div></div>)}
        </fieldset>); })}</Box>}
      <details className="card"><summary className="text-xl font-black text-brand-dark">Đáp án sai của bài tập</summary>
        <p className="mt-1 font-medium text-slate-600">Đổi khi một đáp án sai cũng có thể là đúng.</p>
        <ul className="mt-3 space-y-3">{u.exercises.filter((e) => TYPES[e.type]).map((e) => { const right = f.vocab.find((v) => v.id === u.vocab.find((x) => x.word === e.word)?.id); const ids = wrongOf(e); if (!right) return null; const show = (v: typeof right) => (e.type === "choose_meaning" ? v.meaning : v.word); return (
          <li key={e.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-slate-50 p-3"><span className="w-full font-semibold md:w-72">{TYPES[e.type]}: <b className="text-emerald-800">{show(right)}</b></span>
            {ids.map((id, k) => <select key={k} aria-label={`Đáp án sai ${k + 1} của ${right.word}`} value={id} onChange={(ev) => put({ wrong: { ...f.wrong, [e.id]: ids.map((y, z) => (z === k ? ev.target.value : y)) } })} className="field w-auto flex-1">{f.vocab.filter((v) => v.id === id || (v.id !== right.id && !ids.includes(v.id))).map((v) => <option key={v.id} value={v.id}>{show(v)}</option>)}</select>)}
          </li>); })}</ul>
      </details>
      <Box title="Hoạt động và giá trị"><In label="Chơi cùng bố mẹ" area max={1000} value={f.activity} set={(v) => put({ activity: v })} /><div className="grid gap-3 md:grid-cols-2"><In label="Việc tốt (tiếng Anh)" en area max={500} value={f.valueEn} set={(v) => put({ valueEn: v })} /><In label="Việc tốt (tiếng Việt)" area max={500} value={f.valueVi} set={(v) => put({ valueVi: v })} /></div></Box>
      <div className="sticky bottom-0 z-10 space-y-3 rounded-t-3xl border border-sky-200 bg-white/95 p-3 sm:p-4 shadow-card backdrop-blur-md">
        <Err>{error}</Err>
        <div className="flex gap-2 sm:gap-3"><button disabled={busy || !dirty} value="luu" className="btn-main px-3 text-sm sm:px-6 sm:text-base">Lưu, chờ duyệt</button><button disabled={busy || !dirty} value="duyet" className="btn-soft px-3 text-sm sm:px-6 sm:text-base">Lưu và duyệt luôn</button><Link href={`/quan-tri/${u.id}`} onClick={(e) => { if (dirty && !confirm("Bỏ các thay đổi chưa lưu?")) e.preventDefault(); }} className="btn-soft px-3 text-sm sm:px-6 sm:text-base">Hủy</Link></div>
      </div>
    </form>
  );
}
