"use client";
// Các hoạt động xem và nghe: Từ mới, Vần điệu, Flashcard
import { useEffect, useRef, useState } from "react";
import type { Answer, Unit, Vocab } from "@/lib/types";
import { speak, stopAudio } from "../audio";
import { Pic } from "../Pic";
import { useCheckpoint } from "../StudyTime";
import { Frame, Listen } from "./ui";

export type Done = (answers: Answer[]) => void;
type P = { unit: Unit; back: string; onDone: Done };

export function Words({ unit, back, onDone }: P) {
  const [i, setI] = useState(0);
  const [ipa, setIpa] = useState(unit.grade > 2);
  const check = useCheckpoint();
  const v = unit.vocab[i];
  useEffect(() => { void speak(v.word, { unit: unit.id }); return stopAudio; }, [v.word, unit.id]);
  const go = (n: number) => { check(); if (n >= unit.vocab.length) onDone([]); else setI(n); };
  return (
    <Frame back={back} step={i} total={unit.vocab.length} guide="Nhìn hình, nghe và đọc theo nhé!">
      <article key={v.id} className="card animate-pop space-y-5 text-center">
        <Pic src={v.image} emoji={v.emoji} label={v.meaning} className="mx-auto h-44 w-44 sm:h-52 sm:w-52" />
        <div>
          <p lang="en" className="text-5xl font-black text-brand-dark">{v.word}</p>
          {ipa && v.ipa && <p className="mt-1 text-lg font-semibold text-slate-600">{v.ipa}</p>}
          <p className="mt-1 text-xl font-bold text-brand-sky">{v.meaning}</p>
        </div>
        <Listen text={v.word} unit={unit.id} big />
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-sky-50 p-4 text-left">
          <div><p lang="en" className="text-xl font-extrabold text-brand-dark"><Highlight text={v.example} word={v.word} /></p><p className="font-semibold text-slate-600">{v.exampleVi}</p></div>
          <Listen text={v.example} unit={unit.id} />
        </div>
        {v.ipa && <button onClick={() => setIpa(!ipa)} className="min-h-11 text-sm font-bold text-slate-600 underline">{ipa ? "Ẩn phiên âm" : "Hiện phiên âm"}</button>}
      </article>
      <Nav onPrev={i > 0 ? () => go(i - 1) : undefined} onNext={() => go(i + 1)} last={i === unit.vocab.length - 1} />
    </Frame>
  );
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function Highlight({ text, word }: { text: string; word: string }) {
  return <>{text.split(new RegExp(`(\\b${esc(word)}\\b)`, "i")).map((p, k) => p.toLowerCase() === word.toLowerCase() ? <mark key={k} className="rounded bg-amber-200 px-1 text-inherit">{p}</mark> : p)}</>;
}
export function Nav({ onPrev, onNext, last }: { onPrev?: () => void; onNext: () => void; last?: boolean }) {
  return (
    <div className="flex gap-3">
      {onPrev && <button onClick={onPrev} className="btn-soft flex-1">Trước</button>}
      <button onClick={onNext} className="btn-main flex-2">{last ? "Xong" : "Tiếp theo"}</button>
    </div>
  );
}

export function Chant({ unit, back, onDone }: P) {
  const [step, setStep] = useState(0);
  const [line, setLine] = useState(-1);
  const alive = useRef(true);
  const check = useCheckpoint();
  useEffect(() => { alive.current = true; return () => { alive.current = false; stopAudio(); }; }, []);
  const playAll = async () => {
    for (let k = 0; k < unit.chant.length; k++) {
      if (!alive.current) return;
      setLine(k);
      if (!(await speak(unit.chant[k].en, { unit: unit.id }))) break;
      await new Promise((r) => setTimeout(r, 250));
    }
    if (alive.current) setLine(-1);
  };
  const ph = unit.phonics;
  if (step === 0 && ph)
    return (
      <Frame back={back} step={0} total={2} guide="Cùng tập âm mới nào!">
        <div className="card space-y-5 text-center">
          <p lang="en" className={`font-black text-balance text-brand-primary ${ph.letter.length > 5 ? "text-5xl sm:text-6xl" : "text-7xl sm:text-8xl"}`}>{ph.letter}</p>
          <p className="text-lg font-semibold text-slate-600">{ph.sound}</p>
          <p className="text-lg font-bold text-slate-700">{ph.tipVi}</p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {unit.vocab.slice(0, 8).map((v) => (
              <li key={v.id}><button onClick={() => void speak(v.word, { unit: unit.id })} className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-sky-100 bg-sky-50 p-3 hover:border-brand-primary"><Pic src={v.image} emoji={v.emoji} className="h-16 w-16" /><span lang="en" className="text-xl font-black text-brand-dark">{!ph.words || ph.words.includes(v.word) ? <Sound word={v.word} letter={ph.letter} /> : v.word}</span></button></li>
            ))}
          </ul>
          <p className="text-sm font-semibold text-slate-600">Chạm vào từng hình để nghe.</p>
        </div>
        <Nav onNext={() => { check(); setStep(1); }} />
      </Frame>
    );
  return (
    <Frame back={back} step={1} total={2} guide="Nghe rồi đọc theo nhịp nhé!">
      <ol className="card space-y-3">
        {unit.chant.map((c, k) => (
          <li key={k} className={`flex items-center justify-between gap-3 rounded-2xl p-3 transition ${line === k ? "bg-amber-100 ring-2 ring-amber-400" : "bg-slate-50"}`}>
            <div><p lang="en" className="text-lg font-black text-brand-dark sm:text-xl">{c.en}</p><p className="font-semibold text-slate-600">{c.vi}</p></div>
            <Listen text={c.en} unit={unit.id} />
          </li>
        ))}
      </ol>
      <button onClick={() => void playAll()} className="btn-soft w-full">Nghe cả bài</button>
      <Nav onPrev={ph ? () => setStep(0) : undefined} onNext={() => { check(); onDone([]); }} last />
    </Frame>
  );
}
function Sound({ word, letter }: { word: string; letter: string }) {
  const at = letter.split(" / ").sort((a, b) => b.length - a.length).map((l) => [word.toLowerCase().indexOf(l), l.length]).find(([i]) => i >= 0);
  if (!at) return word;
  return <>{word.slice(0, at[0])}<span className="text-rose-600 underline">{word.slice(at[0], at[0] + at[1])}</span>{word.slice(at[0] + at[1])}</>;
}

export function Flashcards({ unit, back, onDone }: P) {
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const check = useCheckpoint();
  const v: Vocab = unit.vocab[i];
  const mark = (ok: boolean) => {
    const m = { ...marks, [v.id]: ok };
    setMarks(m);
    setFlip(false);
    check();
    if (i + 1 < unit.vocab.length) setI(i + 1);
    else onDone(Object.entries(m).map(([vocab, o]) => ({ vocab, ok: o })));
  };
  const face = "absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl border-2 p-5 shadow-card";
  return (
    <Frame back={back} step={i} total={unit.vocab.length} guide="Chạm vào thẻ để lật!">
      <div className="h-80 sm:h-96" style={{ perspective: 1000 }}>
        <button key={v.id} onClick={() => setFlip(!flip)} aria-label={flip ? `${v.meaning}. ${v.exampleVi} Chạm để lật lại` : `${v.word}. Chạm để xem nghĩa`} className={`flip relative h-full w-full rounded-3xl ${flip ? "flipped" : ""}`}>
          <span aria-hidden className={`${face} border-sky-200 bg-white`}><Pic src={v.image} emoji={v.emoji} className="h-40 w-40 sm:h-52 sm:w-52" /><span lang="en" className="text-4xl font-black text-brand-dark">{v.word}</span></span>
          <span aria-hidden className={`${face} border-indigo-200 bg-indigo-50`} style={{ transform: "rotateY(180deg)" }}><span className="text-3xl font-black text-brand-primary">{v.meaning}</span><span lang="en" className="mt-3 text-xl font-extrabold text-brand-dark">{v.example}</span><span className="text-lg font-semibold text-slate-600">{v.exampleVi}</span></span>
        </button>
      </div>
      <div className="flex items-center justify-center gap-3">
        <button onClick={() => { setI(i - 1); setFlip(false); }} disabled={i === 0} className="btn-soft px-4">Trước</button>
        <Listen text={flip ? v.example : v.word} unit={unit.id} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => mark(false)} className="btn border-2 border-amber-300 bg-amber-50 px-3 text-amber-900 hover:bg-amber-100">↻ Cần ôn lại</button>
        <button onClick={() => mark(true)} className="btn border-2 border-emerald-300 bg-emerald-50 px-3 text-emerald-900 hover:bg-emerald-100">✓ Đã thuộc</button>
      </div>
    </Frame>
  );
}
