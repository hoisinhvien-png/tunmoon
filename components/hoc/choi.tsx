"use client";
// Các trò chơi có chấm: Nghe và chọn hình, Nối từ với hình, Bài tập
import { useEffect, useState } from "react";
import type { Answer, Exercise, Unit } from "@/lib/types";
import { loadPack, speak, stopAudio } from "../audio";
import { Pic } from "../Pic";
import { useCheckpoint } from "../StudyTime";
import { Feedback, Frame, Listen, markClass, Tick, type Mark } from "./ui";
import { Nav, type Done } from "./xem";

export type ListenQ = { exercise: string; unit: string; word: string; meaning: string; options: { word: string; image: string | null; emoji: string | null }[] };

/** Trả lời hai lần: sai lần đầu được nghe lại, sai lần hai mới hiện đáp án. Chỉ lần đầu được ghi điểm. */
function useTwoTries(answer: string) {
  const [tries, setTries] = useState<string[]>([]);
  const solved = tries.includes(answer);
  const over = solved || tries.length >= 2;
  const mark = (o: string): Mark => (over && o === answer ? "ok" : tries.includes(o) ? "bad" : over ? "dim" : "idle");
  return { tries, solved, over, mark, pick: (o: string) => setTries((t) => (t.includes(o) ? t : [...t, o])), reset: () => setTries([]) };
}

export function ListenGame({ questions, back, onDone }: { questions: ListenQ[]; back: string; onDone: Done }) {
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const x = questions[i];
  const t = useTwoTries(x.word);
  const check = useCheckpoint();
  useEffect(() => { void speak(x.word, { unit: x.unit }); return stopAudio; }, [i, x]);
  const choose = (o: string) => {
    if (t.over || t.tries.includes(o)) return;
    if (!t.tries.length) setAnswers([...answers, { exercise: x.exercise, answer: o }]);
    t.pick(o);
    void speak(x.word, { unit: x.unit, slow: o !== x.word });
  };
  const next = () => { check(); if (i + 1 >= questions.length) onDone(answers); else { t.reset(); setI(i + 1); } };
  return (
    <Frame back={back} step={i} total={questions.length} guide="Nghe rồi chạm vào hình đúng">
      <div className="text-center"><Listen text={x.word} unit={x.unit} big name="Nghe từ cần tìm" /></div>
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {x.options.map((o, k) => {
          const m = t.mark(o.word);
          return (
            <button key={o.word} onClick={() => choose(o.word)} disabled={t.over || t.tries.includes(o.word)} aria-label={`Hình ${k + 1}`} className={`relative flex aspect-square items-center justify-center rounded-3xl border-3 p-2 shadow-sm transition ${markClass[m]}`}>
              <Tick m={m} /><Pic src={o.image} emoji={o.emoji} className="h-full max-h-36 w-full max-w-36" />
            </button>
          );
        })}
      </div>
      {t.over ? (
        <><Feedback state={t.solved ? "ok" : "reveal"}>{t.solved ? "Đúng rồi! " : "Đáp án là "}<b lang="en" className="text-xl">{x.word}</b>: {x.meaning}</Feedback><Nav onNext={next} last={i + 1 >= questions.length} /></>
      ) : t.tries.length > 0 && <Feedback state="retry">Gần đúng rồi. Nghe lại và thử lần nữa nhé!</Feedback>}
    </Frame>
  );
}

export type Board = { exercise: string; words: string[]; pics: string[] };
export function MatchGame({ unit, boards, back, onDone }: { unit: Unit; boards: Board[]; back: string; onDone: Done }) {
  const [b, setB] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [first, setFirst] = useState<Record<string, string>>({});
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [miss, setMiss] = useState<string | null>(null);
  const check = useCheckpoint();
  const board = boards[b];
  const by = (w: string) => unit.vocab.find((v) => v.word === w)!;
  useEffect(() => stopAudio, []);
  const pic = (w: string) => {
    if (!picked || done.includes(w)) return;
    if (!(picked in first)) setFirst({ ...first, [picked]: by(w).meaning });
    if (w === picked) { setDone([...done, w]); setPicked(null); setMiss(null); void speak(w, { unit: unit.id }); }
    else { setMiss(w); void speak(picked, { unit: unit.id, slow: true }); }
  };
  const next = () => {
    check();
    const all = [...answers, { exercise: board.exercise, pairs: Object.entries(first) as [string, string][] }];
    if (b + 1 >= boards.length) onDone(all);
    else { setAnswers(all); setB(b + 1); setDone([]); setFirst({}); setPicked(null); setMiss(null); }
  };
  const finished = done.length === board.words.length;
  return (
    <Frame back={back} step={b} total={boards.length} guide="Chạm vào từ, rồi chạm vào hình">
      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        <div className="space-y-3">
          {board.words.map((w) => {
            const ok = done.includes(w);
            return <button key={w} lang="en" disabled={ok} aria-pressed={picked === w} onClick={() => { setPicked(w); setMiss(null); void speak(w, { unit: unit.id }); }} className={`relative flex h-24 w-full items-center justify-center rounded-2xl border-3 px-2 text-2xl font-black text-brand-dark transition sm:h-28 ${ok ? markClass.ok : picked === w ? "border-brand-primary bg-blue-100 ring-4 ring-blue-200" : markClass.idle}`}><Tick m={ok ? "ok" : "idle"} />{w}</button>;
          })}
        </div>
        <div className="space-y-3">
          {board.pics.map((w, k) => {
            const ok = done.includes(w);
            return <button key={w} disabled={ok} onClick={() => pic(w)} aria-label={ok ? `Hình ${by(w).meaning}, đã nối` : `Hình ${k + 1}: ${by(w).meaning}`} className={`relative flex h-24 w-full items-center justify-center rounded-2xl border-3 p-2 transition sm:h-28 ${ok ? markClass.ok : miss === w ? markClass.bad : markClass.idle}`}><Tick m={ok ? "ok" : miss === w ? "bad" : "idle"} /><Pic src={by(w).image} emoji={by(w).emoji} className="h-full w-full" /></button>;
          })}
        </div>
      </div>
      {finished ? <><Feedback state="ok">Giỏi quá! Bé đã nối đúng hết.</Feedback><Nav onNext={next} last={b + 1 >= boards.length} /></>
        : miss ? <Feedback state="retry">Chưa phải hình này. Bé nghe lại rồi chọn hình khác nhé!</Feedback>
        : !picked && done.length === 0 && <p className="text-center font-bold text-slate-600">Bắt đầu bằng cách chạm vào một từ bên trái.</p>}
    </Frame>
  );
}

const GUIDE: Record<string, string> = { choose_meaning: "Từ này nghĩa là gì?", fill_blank: "Chọn từ đúng cho chỗ trống", choose_reply: "Chọn câu trả lời phù hợp" };
export function Quiz({ unit, items, back, onDone }: { unit: Unit; items: Exercise[]; back: string; onDone: Done }) {
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const e = items[i];
  const p = e.payload;
  const t = useTwoTries(p.answer!);
  const check = useCheckpoint();
  const say = (s: string, slow = false) => void speak(s, { unit: unit.id, slow });
  useEffect(() => {
    void loadPack(unit.id);
    if (e.type !== "fill_blank") void speak(e.payload.text!, { unit: unit.id });
    return stopAudio;
  }, [e, unit.id]);
  const full = e.type === "fill_blank" ? p.text!.replace("_____", p.answer!) : "";
  const example = unit.vocab.find((v) => v.word === e.word)?.example ?? full; // giữ chữ hoa đầu câu như bản gốc
  const choose = (o: string) => {
    if (t.over || t.tries.includes(o)) return;
    if (!t.tries.length) setAnswers([...answers, { exercise: e.id, answer: o }]);
    t.pick(o);
    const end = o === p.answer || t.tries.length >= 1;
    if (e.type === "fill_blank") { if (end) say(example); else say(o); }
    else if (e.type === "choose_reply") say(end ? p.answer! : p.text!, !end);
    else say(p.text!, !end);
  };
  const next = () => { check(); if (i + 1 >= items.length) onDone(answers); else { t.reset(); setI(i + 1); } };
  const en = e.type !== "choose_meaning";
  return (
    <Frame back={back} step={i} total={items.length} guide={GUIDE[e.type]}>
      <div key={e.id} className="card animate-pop space-y-3 text-center">
        {e.type === "fill_blank" ? (
          <>
            <p lang="en" className="text-3xl font-black text-brand-dark">{p.text!.split("_____")[0]}<span className={`mx-1 inline-block min-w-20 border-b-4 border-dashed px-2 ${t.over ? "border-emerald-500 text-emerald-700" : "border-brand-primary text-transparent"}`}>{t.over ? p.answer : <span aria-label="chỗ trống">?</span>}</span>{p.text!.split("_____")[1]}</p>
            <p className="text-lg font-semibold text-slate-600">{p.hintVi}</p>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-4"><p lang="en" className="text-4xl font-black text-brand-dark">{p.text}</p><Listen text={p.text!} unit={unit.id} /></div>
        )}
      </div>
      <div className="space-y-3">
        {p.options!.map((o) => {
          const m = t.mark(o);
          return (
            <div key={o} className="flex items-center gap-2">
              <button lang={en ? "en" : undefined} onClick={() => choose(o)} disabled={t.over || t.tries.includes(o)} className={`relative min-h-16 flex-1 rounded-2xl border-3 px-10 py-3 text-xl font-extrabold text-brand-dark transition ${markClass[m]}`}><Tick m={m} />{o}</button>
              {en && <Listen text={o} unit={unit.id} slow={false} />}
            </div>
          );
        })}
      </div>
      {t.over ? <><Feedback state={t.solved ? "ok" : "reveal"}>{t.solved ? "Đúng rồi! Giỏi lắm!" : <>Đáp án là <b>{p.answer}</b></>}</Feedback><Nav onNext={next} last={i + 1 >= items.length} /></>
        : t.tries.length > 0 && <Feedback state="retry">Gần đúng rồi. Thử lần nữa nhé!</Feedback>}
    </Frame>
  );
}
