import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Player } from "@/components/hoc/Player";
import { Locked } from "@/components/Locked";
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
  const { unit, student, locked } = await openUnit(p.unit);
  if (locked) return <Locked title="Bài này cần tài khoản" text="Bố mẹ tạo tài khoản miễn phí để mở mọi bài và lưu tiến độ của bé." />;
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
  // Một lượt 7 câu: 3 câu nghĩa, 3 câu điền từ, 1 câu trả lời; hai nhóm đầu lấy từ khác nhau khi đủ từ
  const meaning = shuffle(of("choose_meaning")).slice(0, 3);
  const used = new Set(meaning.map((e) => e.word));
  const blanks = shuffle(of("fill_blank")).sort((a, b) => Number(used.has(a.word)) - Number(used.has(b.word))).slice(0, 3);
  const quiz = [...meaning, ...blanks, ...of("choose_reply").slice(0, 1)].map((e) => ({ ...e, payload: { ...e.payload, options: shuffle(e.payload.options!) } }));
  return <Player key={p.kind} kind={p.kind} unit={unit} student={student && { id: student.id, voice: student.voice, outfit: student.outfit }} listen={listen} boards={boards} quiz={quiz} />;
}
