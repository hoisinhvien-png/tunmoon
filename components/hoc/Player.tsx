"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ACTIVITIES } from "@/lib/activities";
import type { Answer, Exercise, RoundResult, Student, Unit } from "@/lib/types";
import { loadPack, speak } from "../audio";
import { newId, submitRound } from "../client";
import { Mascot } from "../Mascot";
import { Icon } from "../Pic";
import { ListenGame, MatchGame, Quiz, type Board, type ListenQ } from "./choi";
import { Dialogue, Speaking } from "./noi";
import { Chant, Flashcards, Words } from "./xem";

type Props = {
  kind: string; unit: Unit | null; student: Pick<Student, "id" | "voice" | "outfit"> | null;
  listen?: ListenQ[]; boards?: Board[]; quiz?: Exercise[];
};

export function Player({ kind, unit, student, listen, boards, quiz }: Props) {
  const router = useRouter();
  const [result, setResult] = useState<RoundResult | "offline" | "saving" | null>(null);
  const [error, setError] = useState("");
  const [again, setAgain] = useState(0);
  const id = useRef<string>("");
  const last = useRef<Answer[]>([]);
  const back = unit ? `/hoc/${unit.id}` : "/so-tay";
  useEffect(() => { if (unit) void loadPack(unit.id); void loadPack("chung"); }, [unit]);

  const onDone = useCallback(async (answers: Answer[]) => {
    id.current ||= newId();
    last.current = answers;
    setError("");
    setResult("saving");
    try {
      const r = await submitRound(student?.id ?? null, unit?.id ?? null, kind, answers, id.current);
      setResult(r);
      void speak("Great job!", { unit: "chung" });
      router.refresh();
    } catch (e) { setError((e as Error).message); }
  }, [student, unit, kind, router]);

  if (result) {
    const at = ACTIVITIES.findIndex((a) => a.kind === kind);
    const next = unit && ACTIVITIES[at + 1];
    const r = typeof result === "object" ? result : null;
    return (
      <div className="mx-auto max-w-lg animate-pop space-y-5 text-center">
        <Mascot outfit={student?.outfit} className="mx-auto h-48 w-48" />
        <h1 className="text-4xl font-black text-brand-dark">{r?.unitDone ? "Bé đã học xong cả bài!" : "Giỏi lắm!"}</h1>
        {error ? <div role="alert" className="space-y-3 rounded-2xl border-2 border-rose-200 bg-rose-50 p-4 font-bold text-rose-900"><p>{error}</p><button onClick={() => void onDone(last.current)} className="btn-soft">Thử gửi lại</button></div>
          : result === "saving" ? <p className="text-lg font-bold text-slate-600">Đang lưu kết quả...</p>
          : result === "offline" ? <p className="rounded-2xl bg-amber-50 p-4 font-bold text-amber-900">Mất mạng rồi. Kết quả được giữ trên máy này và sẽ tự gửi khi có mạng.</p>
          : r!.gained > 0 ? <p className="inline-flex items-center gap-3 rounded-full border-2 border-amber-300 bg-amber-50 px-6 py-3 text-3xl font-black text-amber-800"><Icon name="ui-star" className="h-10 w-10" />+{r!.gained} sao</p>
          : <p className="rounded-2xl bg-sky-50 p-4 font-bold text-brand-dark">{r!.capped ? "Hôm nay bé đã nhận đủ sao rồi. Mai mình học tiếp nhé!" : "Hoạt động này đã nhận sao hôm nay. Bé luyện thêm là giỏi lắm!"}</p>}
        <div className="grid gap-3">
          {next ? <Link href={`/hoc/${unit.id}/${next.kind}`} className="btn-main"><Icon name={next.icon} className="h-7 w-7" />Tiếp theo: {next.title}</Link> : <Link href={back} className="btn-main">{unit ? "Về bài học" : "Về sổ tay"}</Link>}
          <div className="grid grid-cols-2 gap-3">
            {unit ? <button onClick={() => { id.current = ""; setResult(null); setAgain(again + 1); }} disabled={result === "saving"} className="btn-soft px-3">Làm lại</button> : <Link href="/" className="btn-soft px-3">Trang chủ</Link>}
            <Link href={unit ? (next ? back : `/lop/${unit.grade}`) : "/lop/1"} className="btn-soft px-3">{unit ? (next ? "Về bài học" : "Bài khác") : "Bài học"}</Link>
          </div>
        </div>
      </div>
    );
  }
  const p = { back, onDone: (a: Answer[]) => void onDone(a) };
  if (kind === "on-tap" || kind === "nghe-chon") return <ListenGame {...p} key={again} questions={listen!} />;
  if (!unit) return null;
  switch (kind) {
    case "tu-moi": return <Words {...p} key={again} unit={unit} />;
    case "van-dieu": return <Chant {...p} key={again} unit={unit} />;
    case "flashcard": return <Flashcards {...p} key={again} unit={unit} />;
    case "noi-tu": return <MatchGame {...p} key={again} unit={unit} boards={boards!} />;
    case "hoi-thoai": return <Dialogue {...p} key={again} unit={unit} />;
    case "luyen-noi": return <Speaking {...p} key={again} unit={unit} allowed={!!student?.voice} guest={!student} />;
    case "bai-tap": return <Quiz {...p} key={again} unit={unit} items={quiz!} />;
  }
  return null;
}
