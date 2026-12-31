"use client";
// Hội thoại (nghe, đóng vai) và Luyện nói
import { useEffect, useRef, useState } from "react";
import type { Answer, Unit } from "@/lib/types";
import { speak, stopAudio } from "../audio";
import { Icon, Pic } from "../Pic";
import { useCheckpoint } from "../StudyTime";
import { Feedback, Frame, Listen } from "./ui";
import { Nav, type Done } from "./xem";

const LOOK: Record<string, string> = { An: "bg-sky-600", Tom: "bg-emerald-700", Vy: "bg-rose-600", Kim: "bg-purple-600", Bin: "bg-amber-700", "Miss Hana": "bg-indigo-700", Seller: "bg-teal-700" };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function Dialogue({ unit, back, onDone }: { unit: Unit; back: string; onDone: Done }) {
  const speakers = [...new Set(unit.dialogue.map((d) => d.speaker))];
  const [role, setRole] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const [line, setLine] = useState(-1);
  const [mine, setMine] = useState(false);
  const [heard, setHeard] = useState(false);
  const run = useRef(0);
  const go = useRef<() => void>(() => {});
  const check = useCheckpoint();
  useEffect(() => () => { run.current++; stopAudio(); }, []);

  const play = async (as: string | null) => {
    const id = ++run.current;
    setRole(as);
    for (let k = 0; k < unit.dialogue.length; k++) {
      const d = unit.dialogue[k];
      setLine(k);
      if (d.speaker === as) {
        setMine(true);
        stopAudio();
        await new Promise<void>((r) => { go.current = r; });
        if (run.current !== id) return;
        setMine(false);
      } else {
        await speak(d.en, { unit: unit.id, speaker: d.speaker, slow });
        if (run.current !== id) return;
        await wait(350);
      }
      if (run.current !== id) return;
    }
    setLine(-1);
    setHeard(true);
  };
  const start = (as: string | null) => { setMine(false); void play(as); };
  return (
    <Frame back={back} step={heard ? 1 : 0} total={2} guide={mine ? "Đến lượt bé nói!" : role ? `Bé đóng vai ${role}` : "Nghe các bạn nói chuyện"}>
      <ol className="card space-y-4">
        {unit.dialogue.map((d, k) => {
          const right = speakers.indexOf(d.speaker) % 2 === 1;
          return (
            <li key={k} className={`flex items-start gap-3 ${right ? "flex-row-reverse" : ""}`}>
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-black text-white ${LOOK[d.speaker] ?? "bg-slate-600"}`}>{d.speaker.split(" ").pop()}</span>
              <div className={`flex max-w-[80%] items-center gap-3 rounded-3xl border-2 p-3 transition ${line === k ? "border-amber-400 bg-amber-50 ring-4 ring-amber-100" : "border-sky-100 bg-sky-50"}`}>
                <div><p lang="en" className="text-lg font-black text-brand-dark">{d.en}</p><p className="font-semibold text-slate-600">{d.vi}</p></div>
                <Listen text={d.en} speaker={d.speaker} unit={unit.id} slow={false} />
              </div>
            </li>
          );
        })}
      </ol>
      {mine ? <button onClick={() => go.current()} className="btn-main w-full">Bé nói xong rồi</button> : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <button onClick={() => start(null)} className="btn-soft px-3">Nghe cả bài</button>
            {speakers.map((s) => <button key={s} onClick={() => start(s)} className="btn-soft px-3">Đóng vai {s}</button>)}
          </div>
          <label className="flex min-h-12 items-center justify-center gap-3 font-bold text-slate-700"><input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} className="h-6 w-6 accent-emerald-600" />Nói chậm<svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden><use href="/hinh.svg#turtle" /></svg></label>
          <Nav onNext={() => { check(); onDone([]); }} last />
        </>
      )}
      <Patterns unit={unit} />
    </Frame>
  );
}
function Patterns({ unit }: { unit: Unit }) {
  return (
    <section className="rounded-3xl border border-amber-200 bg-amber-50 p-4">
      <h2 className="font-black text-amber-900">Mẫu câu của bài</h2>
      <ul className="mt-2 space-y-1">{unit.patterns.map((p) => <li key={p.en}><b lang="en" className="text-lg text-brand-dark">{p.en}</b> <span className="font-semibold text-slate-700">{p.vi}</span></li>)}</ul>
    </section>
  );
}

// ---------- Luyện nói ----------
type Item = { vocab: string; target: "word" | "example"; en: string; vi: string; image: string | null; emoji: string | null };
type Heard = { text: string; words: { w: string; ok: boolean }[]; ok: boolean };
const norm = (s: string) => s.toLowerCase().replace(/[^a-z' ]/g, " ").replace(/\s+/g, " ").trim().split(" ");

function compare(target: string, alts: string[]): Heard {
  const want = target.replace(/-/g, " ").split(/\s+/);
  let best: Heard = { text: alts[0] ?? "", words: want.map((w) => ({ w, ok: false })), ok: false };
  for (const a of alts) {
    const pool = norm(a.replace(/-/g, " "));
    const words = want.map((w) => {
      const at = pool.indexOf(norm(w).join(" "));
      if (at >= 0) pool.splice(at, 1);
      return { w, ok: at >= 0 };
    });
    const n = words.filter((x) => x.ok).length;
    if (n > best.words.filter((x) => x.ok).length) best = { text: a, words, ok: n / want.length >= 0.75 };
  }
  return best;
}

export function Speaking({ unit, allowed, guest, back, onDone }: { unit: Unit; allowed: boolean; guest: boolean; back: string; onDone: Done }) {
  const items: Item[] = [
    ...unit.vocab.map((v) => ({ vocab: v.id, target: "word" as const, en: v.word, vi: v.meaning, image: v.image, emoji: v.emoji })),
    ...(unit.vocab.length <= 4 ? unit.vocab.map((v) => ({ vocab: v.id, target: "example" as const, en: v.example, vi: v.exampleVi, image: v.image, emoji: v.emoji })) : []),
  ];
  const [i, setI] = useState(0);
  const [mode, setMode] = useState<"none" | "recognize" | "record">("none");
  const [busy, setBusy] = useState(false);
  const [heard, setHeard] = useState<Heard | null>(null);
  const [clip, setClip] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [answers, setAnswers] = useState<Answer[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const stop = useRef<(() => void) | null>(null);
  const check = useCheckpoint();
  const it = items[i];

  useEffect(() => {
    if (!allowed) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    setMode(w.SpeechRecognition || w.webkitSpeechRecognition ? "recognize" : typeof MediaRecorder !== "undefined" && navigator.mediaDevices ? "record" : "none");
  }, [allowed]);
  useEffect(() => { void speak(it.en, { unit: unit.id }); return () => { stop.current?.(); stopAudio(); }; }, [it.en, unit.id]);
  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip); }, [clip]);

  const add = (ok: boolean | null) => setAnswers((a) => [...a, { vocab: it.vocab, target: it.target, ok }]);
  const recognize = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    const r = new (w.SpeechRecognition || w.webkitSpeechRecognition)();
    r.lang = "en-US";
    r.maxAlternatives = 5;
    r.interimResults = false;
    let got = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    r.onresult = (e: any) => {
      got = true;
      const h = compare(it.en, Array.from(e.results[0] as ArrayLike<{ transcript: string }>).map((a) => a.transcript));
      setHeard(h);
      add(h.ok);
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    r.onerror = (e: any) => {
      if (e.error === "aborted") return;
      got = true;
      if (e.error === "no-speech") setNote("Máy chưa nghe thấy gì. Bé nói to hơn một chút nhé!");
      else if (e.error === "not-allowed" && !e.message?.includes("service")) { setNote("Micro đang tắt. Nhờ bố mẹ cho phép dùng micro trong trình duyệt."); setMode("none"); }
      else { setNote("Máy chưa nhận diện được giọng nói. Bé ghi âm rồi tự nghe lại nhé!"); setMode(typeof MediaRecorder !== "undefined" ? "record" : "none"); }
    };
    r.onend = () => { stop.current = null; setBusy(false); if (!got) setNote("Máy chưa nghe rõ. Bé thử lại nhé!"); };
    stop.current = () => r.abort();
    r.start();
    setBusy(true);
  };
  const record = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const parts: Blob[] = [];
      let keep = true;
      const timer = setTimeout(() => rec.state === "recording" && rec.stop(), 8000);
      rec.ondataavailable = (e) => parts.push(e.data);
      rec.onstop = () => {
        clearTimeout(timer);
        stream.getTracks().forEach((t) => t.stop());
        stop.current = null;
        if (!keep) return;
        setBusy(false);
        setClip(URL.createObjectURL(new Blob(parts, { type: rec.mimeType })));
        add(null);
      };
      stop.current = () => { keep = false; if (rec.state === "recording") rec.stop(); };
      finish.current = () => rec.stop();
      rec.start();
      setBusy(true);
    } catch { setNote("Micro đang tắt. Bé cứ nghe rồi nói theo nhé!"); setMode("none"); }
  };
  const finish = useRef<() => void>(() => {});
  const mic = () => { stopAudio(); setNote(""); setHeard(null); setClip(null); if (mode === "recognize") recognize(); else void record(); };
  const next = () => {
    stop.current?.();
    check();
    setHeard(null); setClip(null); setNote(""); setBusy(false);
    if (i + 1 >= items.length) onDone(answers); else setI(i + 1);
  };
  return (
    <Frame back={back} step={i} total={items.length} guide={mode === "none" ? "Nghe mẫu rồi nói theo thật to!" : "Nghe mẫu, bấm micro rồi nói!"}>
      <div key={i} className="card animate-pop space-y-4 text-center">
        <Pic src={it.image} emoji={it.emoji} label={it.vi} className="mx-auto h-32 w-32" />
        <p lang="en" className="text-4xl font-black text-brand-dark">
          {heard ? heard.words.map((x, k) => <span key={k} className={x.ok ? "text-emerald-700" : "text-rose-700 underline decoration-dashed"}>{x.w}{" "}</span>) : it.en}
        </p>
        <p className="text-lg font-semibold text-slate-600">{it.vi}</p>
        <Listen text={it.en} unit={unit.id} big />
      </div>
      {mode !== "none" && (
        <div className="text-center">
          <button onClick={busy ? () => (mode === "record" ? finish.current() : stop.current?.()) : mic} className={`mx-auto flex h-24 w-24 items-center justify-center rounded-full shadow-lg transition active:scale-95 ${busy ? "animate-pulse bg-rose-600" : "bg-amber-300 hover:bg-amber-400"}`} aria-label={busy ? "Dừng" : "Bấm để nói"}>{busy ? <span className="h-8 w-8 rounded-md bg-white" /> : <Icon name="ui-mic" className="h-12 w-12" />}</button>
          <p className="mt-2 font-bold text-slate-700">{busy ? "Đang nghe bé nói..." : "Bấm để nói"}</p>
        </div>
      )}
      {heard && <Feedback state={heard.ok ? "ok" : "retry"}>{heard.ok ? "Hay quá! " : "Cố lên, bé thử lại nhé! "}Máy nghe được: <span lang="en">“{heard.text}”</span></Feedback>}
      {clip && <div className="card space-y-2 text-center"><p className="font-bold">Bé nghe lại giọng mình, rồi nghe giọng mẫu nhé!</p><audio controls src={clip} className="mx-auto w-full max-w-sm" /></div>}
      {note && <Feedback state="retry">{note}</Feedback>}
      {!allowed && <p className="rounded-2xl bg-slate-100 px-4 py-3 text-center text-sm font-semibold text-slate-700">Micro đang tắt vì chưa có đồng ý của bố mẹ. {guest ? "Bố mẹ tạo tài khoản miễn phí để bật." : "Bố mẹ bật trong Góc Phụ huynh."}</p>}
      <Nav onNext={next} last={i + 1 >= items.length} />
    </Frame>
  );
}
