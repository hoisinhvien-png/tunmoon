import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Player } from "@/components/hoc/Player";
import { getStudent } from "@/lib/auth";
import { getUnit, shuffle } from "@/lib/content";
import { notebook } from "@/lib/progress";
export const metadata: Metadata = { title: "Ôn từ đến hạn" };
export default async function Page() {
  const s = await getStudent();
  if (!s) redirect("/so-tay");
  const due = (await notebook(s.id)).filter((w) => w.due).slice(0, 10);
  if (!due.length) redirect("/so-tay");
  const units = new Map(await Promise.all([...new Set(due.map((w) => w.unit))].map(async (u) => [u, (await getUnit(u))!] as const)));
  const listen = shuffle(due).map((w) => ({
    exercise: w.exercise, unit: w.unit, word: w.word, meaning: w.meaning,
    options: shuffle(w.options).map((o) => { const v = units.get(w.unit)!.vocab.find((x) => x.word === o)!; return { word: o, image: v.image, emoji: v.emoji }; }),
  }));
  return <Player kind="on-tap" unit={null} student={{ id: s.id, voice: s.voice, outfit: s.outfit }} listen={listen} />;
}
