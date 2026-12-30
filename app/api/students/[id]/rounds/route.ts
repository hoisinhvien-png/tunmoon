import { api } from "@/lib/api";
import { needOwnStudent, needSession } from "@/lib/auth";
import { recordRound } from "@/lib/progress";
export const POST = api<{ params: Promise<{ id: string }> }>(async (b, ctx) => {
  const id = await needOwnStudent((await ctx.params).id, await needSession());
  return recordRound(id, { id: String(b.id), unit: b.unit ?? null, kind: String(b.kind), answers: b.answers });
});
