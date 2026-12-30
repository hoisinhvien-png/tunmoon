"use client";
// Giọng đọc Mỹ tạo sẵn cho từng Unit (public/audio). Thiếu tệp thì dùng giọng của thiết bị.
type Pack = Record<string, string>;
const packs = new Map<string, Promise<Pack>>();
export function loadPack(unit: string): Promise<Pack> {
  let p = packs.get(unit);
  if (!p) {
    p = fetch(`/audio/${unit}.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch(() => { packs.delete(unit); return {}; });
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

// ---------- Loa dùng chung ----------
// iPhone, iPad và trình duyệt trong Zalo, Facebook chỉ cho phát tiếng khi lệnh phát nằm ngay trong cú chạm.
// Vì vậy app dùng một loa duy nhất và "mở khóa" nó ở lần chạm đầu tiên, trước khi tải tệp giọng đọc.
let speaker: HTMLAudioElement | null = null;
let unlocked = false;
let urls: string[] = [];
const loa = () => (speaker ??= Object.assign(new Audio(), { preload: "auto" }));
const toUrl = (b64: string, type: string) => URL.createObjectURL(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type }));
function silence() {
  const n = 400; // 0,05 giây im lặng
  const b = new Uint8Array(44 + n).fill(128);
  const v = new DataView(b.buffer);
  const str = (at: number, t: string) => { for (let i = 0; i < t.length; i++) b[at + i] = t.charCodeAt(i); };
  str(0, "RIFF"); v.setUint32(4, 36 + n, true); str(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); str(36, "data"); v.setUint32(40, n, true);
  return URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
}
if (typeof window !== "undefined") {
  const events = ["touchend", "click", "keydown"] as const;
  const quiet = silence();
  const unlock = () => {
    if (unlocked || current) return;
    const a = loa();
    a.onended = a.onerror = null;
    a.src = quiet;
    a.play().then(() => { unlocked = true; for (const e of events) window.removeEventListener(e, unlock, true); }, () => {});
  };
  for (const e of events) window.addEventListener(e, unlock, true);
}

// ---------- Báo cho màn hình biết khi trình duyệt chặn tiếng ----------
type Last = { text: string; opt: { unit: string; speaker?: string; slow?: boolean } };
let blocked: Last | null = null;
const listeners = new Set<() => void>();
const setBlocked = (b: Last | null) => { if (b !== blocked) { blocked = b; for (const f of listeners) f(); } };
export const onBlocked = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const isBlocked = () => blocked !== null;
export const replay = () => (blocked ? speak(blocked.text, blocked.opt) : Promise.resolve(false));

/** Đọc một câu. Trả về true khi đọc xong, false khi bị ngắt hoặc trình duyệt chặn tự phát. */
export async function speak(text: string, opt: Last["opt"]): Promise<boolean> {
  stopAudio();
  const mine = turn;
  const pack = await loadPack(opt.unit);
  if (mine !== turn) return false;
  const data = (opt.speaker && pack[`@${opt.speaker}:${text}`]) || pack[text];
  const byDevice = () => device(text, "en-US", opt.slow ? 0.55 : 0.9);
  if (!data) return byDevice();
  const ok = await new Promise<boolean | "error">((resolve) => {
    const audio = loa();
    for (const u of urls) URL.revokeObjectURL(u);
    urls = [toUrl(data, "audio/mpeg")];
    let finished = false;
    current = { audio, done: () => resolve(finished) };
    audio.onended = () => { finished = true; resolve(true); };
    audio.onerror = () => resolve("error");
    audio.src = urls[0];
    audio.defaultPlaybackRate = audio.playbackRate = opt.slow ? 0.65 : 1;
    audio.play().then(
      () => { if (mine === turn) setBlocked(null); },
      (e: Error) => {
        if (mine !== turn) return resolve(false);
        if (e.name === "NotAllowedError") { setBlocked({ text, opt }); resolve(false); } else resolve("error");
      });
  });
  if (mine === turn) current = null;
  if (ok !== "error") return ok;
  return mine === turn ? byDevice() : false; // tệp hỏng: dùng giọng của thiết bị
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
