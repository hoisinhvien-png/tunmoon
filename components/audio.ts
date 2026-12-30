"use client";
// Giọng đọc Mỹ tạo sẵn cho từng Unit (public/audio). Thiếu tệp thì dùng giọng của thiết bị.
type Pack = Record<string, string>;
const packs = new Map<string, Promise<Pack>>();
export function loadPack(unit: string): Promise<Pack> {
  let p = packs.get(unit);
  if (!p) {
    p = fetch(`/audio/${unit}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => { packs.delete(unit); return {}; });
    packs.set(unit, p);
  }
  return p;
}

let current: { audio?: HTMLAudioElement; done: () => void } | null = null;
let turn = 0;
export function stopAudio() {
  turn++;
  current?.audio?.pause();
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  current?.done();
  current = null;
}

/** Đọc một câu. Trả về true khi đọc xong, false khi bị ngắt hoặc trình duyệt chặn tự phát. */
export async function speak(text: string, opt: { unit: string; speaker?: string; slow?: boolean }): Promise<boolean> {
  stopAudio();
  const mine = turn;
  const pack = await loadPack(opt.unit);
  if (mine !== turn) return false;
  const data = (opt.speaker && pack[`@${opt.speaker}:${text}`]) || pack[text];
  if (!data) return device(text, "en-US", opt.slow ? 0.55 : 0.9);
  return new Promise((resolve) => {
    const audio = new Audio(`data:audio/mpeg;base64,${data}`);
    audio.playbackRate = opt.slow ? 0.65 : 1;
    let finished = false;
    current = { audio, done: () => resolve(finished) };
    audio.onended = () => { finished = true; resolve(true); };
    audio.onerror = () => resolve(false);
    audio.play().catch(() => resolve(false));
  });
}

const voiceFor = (lang: string) => speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-").toLowerCase().startsWith(lang.toLowerCase()));
function device(text: string, lang: string, rate: number): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === "undefined") return resolve(false);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = rate;
    const v = voiceFor(lang);
    if (v) u.voice = v;
    let finished = false;
    current = { done: () => resolve(finished) };
    u.onend = () => { finished = true; resolve(true); };
    u.onerror = () => resolve(false);
    speechSynthesis.speak(u);
  });
}
/** Đọc hướng dẫn tiếng Việt cho bé chưa đọc thạo. */
export function speakVi(text: string) {
  stopAudio();
  return device(text, "vi-VN", 0.95);
}
export const hasVietnamese = () => typeof speechSynthesis !== "undefined" && !!voiceFor("vi");
