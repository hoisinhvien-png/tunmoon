"use client";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { call, flushQueue } from "./client";
import { stopAudio } from "./audio";
import { Mascot } from "./Mascot";

const REST_MS = 5 * 60_000;
const Ctx = createContext<() => void>(() => {});
/** Gọi khi bé vừa xong một câu: hết giờ thì nghỉ, không cắt ngang câu đang làm. */
export const useCheckpoint = () => useContext(Ctx);

export function StudyTime({ student, sessionMin, dailyMin, children }: { student: number; sessionMin: number; dailyMin: number; children: React.ReactNode }) {
  const session = useRef(0);
  const unsent = useRef(0);
  const today = useRef(0);
  const [rest, setRest] = useState<null | "session" | "day">(null);
  const [left, setLeft] = useState(0);
  const kS = `tm_phien_hoc_${student}`;
  const kR = `tm_nghi_${student}`;

  const send = useCallback(async () => {
    const s = unsent.current;
    unsent.current = 0;
    try {
      const r = await call<{ today: number }>(`/api/students/${student}/study-time`, "POST", { seconds: s });
      today.current = r.today;
    } catch { unsent.current += s; }
  }, [student]);

  const check = useCallback(() => {
    if (today.current + unsent.current >= dailyMin * 60) { stopAudio(); setRest("day"); return; }
    const until = Number(localStorage.getItem(kR) ?? 0);
    if (until > Date.now()) { stopAudio(); setRest("session"); return; }
    if (session.current >= sessionMin * 60) {
      localStorage.setItem(kR, String(Date.now() + REST_MS));
      session.current = 0;
      localStorage.setItem(kS, "0");
      stopAudio();
      setRest("session");
    }
  }, [dailyMin, sessionMin, kR, kS]);

  useEffect(() => {
    session.current = Number(localStorage.getItem(kS) ?? 0);
    if (Date.now() - Number(localStorage.getItem(`${kS}_luc`) ?? 0) > REST_MS) session.current = 0; // đã nghỉ đủ lâu
    void flushQueue(student);
    void send().then(check);
    let last = Date.now();
    let active = Date.now();
    const touch = () => { active = Date.now(); };
    addEventListener("pointerdown", touch);
    addEventListener("keydown", touch);
    const t = setInterval(() => {
      const now = Date.now();
      const step = Math.min(5, (now - last) / 1000);
      last = now;
      if (document.hidden || now - active > 120_000) return; // không tính khi bé rời màn hình
      session.current += step;
      unsent.current += step;
      localStorage.setItem(kS, String(session.current));
      localStorage.setItem(`${kS}_luc`, String(now));
      if (unsent.current >= 30) void send();
    }, 2000);
    const online = () => void flushQueue(student);
    addEventListener("online", online);
    // Đóng tab hoặc tải lại trang: gửi nốt số giây chưa gửi
    const leave = () => {
      if (unsent.current < 1) return;
      void fetch(`/api/students/${student}/study-time`, { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ seconds: unsent.current }) }).catch(() => {});
      unsent.current = 0;
    };
    addEventListener("pagehide", leave);
    return () => {
      clearInterval(t);
      removeEventListener("pointerdown", touch);
      removeEventListener("keydown", touch);
      removeEventListener("online", online);
      removeEventListener("pagehide", leave);
      if (unsent.current > 1) void send();
    };
  }, [student, kS, send, check]);

  useEffect(() => {
    if (rest !== "session") return;
    const tick = () => {
      const ms = Number(localStorage.getItem(kR) ?? 0) - Date.now();
      if (ms <= 0) setRest(null); else setLeft(ms);
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [rest, kR]);

  return (
    <Ctx value={check}>
      <div inert={rest !== null}>{children}</div>
      {rest && (
        <div role="dialog" aria-modal="true" aria-labelledby="nghi" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 overflow-y-auto bg-brand-dark p-6 text-center text-white">
          <Mascot sleeping className="h-52 w-52" />
          <h2 id="nghi" className="text-3xl font-black">TunMoon đi ngủ rồi!</h2>
          {rest === "day" ? (
            <p className="max-w-md text-lg font-semibold text-sky-100">Hôm nay bé đã học đủ thời gian. Mai mình học tiếp nhé!</p>
          ) : (
            <>
              <p className="max-w-md text-lg font-semibold text-sky-100">Bé đứng dậy, nhìn ra xa và uống nước nhé. Bài đang làm vẫn được giữ.</p>
              <p className="text-2xl font-black tabular-nums text-amber-300">Học tiếp sau {Math.floor(left / 60000)}:{String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}</p>
            </>
          )}
          <Link href="/phu-huynh" className="btn border-2 border-sky-300 text-white hover:bg-white/10">Góc Phụ huynh</Link>
        </div>
      )}
    </Ctx>
  );
}
