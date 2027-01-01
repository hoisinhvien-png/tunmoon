import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Player } from "@/components/hoc/Player";
import { LockedUnit } from "@/components/Locked";
import { openUnit } from "@/lib/access";
import { ACTIVITIES } from "@/lib/activities";
import { shuffle } from "@/lib/content";

type P = { params: Promise<{ unit: string; kind: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { kind } = await params;
  return { title: ACTIVITIES.find((a) => a.kind === kind)?.title ?? "Bài học" };
}
export default async function Page({ params }: P) {
  const p = await params;
  if (!ACTIVITIES.some((a) => a.kind === p.kind)) notFound();
  const { unit, student, signedIn, total, open, lock } = await openUnit(p.unit);
  if (lock) return <LockedUnit lock={lock} grade={unit.grade} total={total} open={open} signedIn={signedIn} />;
  const of = (t: string) => unit.exercises.filter((e) => e.type === t);
  const word = (w: string) => unit.vocab.find((v) => v.word === w)!;
  const listen = shuffle(of("listen_choose")).map((e) => ({
    exercise: e.id, unit: unit.id, word: e.payload.answer!, meaning: word(e.payload.answer!).meaning,
    options: shuffle(e.payload.options!).map((w) => ({ word: w, image: word(w).image, emoji: word(w).emoji })),
  }));
  const boards = of("match").map((e) => {
    const words = e.payload.pairs!.map((x) => x.left);
    return { exercise: e.id, words: shuffle(words), pics: shuffle(words) };
  });
  // Lớp 1: 3 câu nghĩa, 3 câu điền từ, 1 câu trả lời. Lớp 2 thêm xếp từ thành câu, từ lớp 3 thêm ghép chữ.
  // Các nhóm lấy từ khác nhau khi đủ từ.
  const used = new Set<string | null>();
  const take = (t: string, n: number) => {
    const got = shuffle(of(t)).sort((a, b) => Number(used.has(a.word)) - Number(used.has(b.word))).slice(0, n);
    for (const e of got) used.add(e.word);
    return got;
  };
  const n = unit.grade === 1 ? 3 : 2;
  const quiz = [...take("choose_meaning", n), ...take("fill_blank", n), ...take("order_words", 2), ...take("spell", 2), ...of("choose_reply").slice(0, 1)]
    .map((e) => (e.payload.options ? { ...e, payload: { ...e.payload, options: shuffle(e.payload.options) } } : e));
  return <Player key={p.kind} kind={p.kind} unit={unit} student={student && { id: student.id, voice: student.voice, outfit: student.outfit }} listen={listen} boards={boards} quiz={quiz} />;
}
