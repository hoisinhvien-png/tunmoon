export type Vocab = {
  id: string; word: string; ipa: string | null; meaning: string;
  example: string; exampleVi: string; image: string | null; emoji: string | null;
};
export type Exercise = {
  id: string; type: string; prompt: string; word: string | null;
  payload: { text?: string; audioText?: string; hintVi?: string; options?: string[]; answer?: string; tokens?: string[]; letters?: string; pairs?: { left: string; right: string }[] };
};
export type Line = { speaker: string; en: string; vi: string };
export type Unit = {
  id: string; grade: number; number: number; title: string; titleVi: string; isExtra: boolean; bookRef: string | null;
  status: "draft" | "published"; reviewed: boolean; activity: string; valueEn: string; valueVi: string;
  phonics: { letter: string; sound: string; tipVi: string; words?: string[] } | null;
  chant: { en: string; vi: string }[];
  vocab: Vocab[]; patterns: { en: string; vi: string }[]; dialogue: Line[]; exercises: Exercise[];
};
export type UnitCard = { id: string; number: number; title: string; titleVi: string; isExtra: boolean; image: string | null; words: string[]; access: Access };
/** Mức mở riêng của bài do quản trị đặt. auto: theo mức chung. */
export type Access = "auto" | "locked" | "account" | "all";
export type Student = {
  id: number; name: string; grade: number; stars: number; streak: number;
  sessionLimit: number; dailyLimit: number; voice: boolean; outfit: { slot: string; icon: string }[];
};
export type Answer = { exercise?: string; vocab?: string; answer?: string; pairs?: [string, string][]; ok?: boolean | null; target?: "word" | "example" };
export type Round = { id: string; unit: string | null; kind: string; answers: Answer[] };
export type RoundResult = { gained: number; stars: number; unitDone: boolean; streak: number; capped: boolean };
