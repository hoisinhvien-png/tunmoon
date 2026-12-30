import { lockOf, unitPlace } from "@/lib/access";
import { api, ApiError } from "@/lib/api";
import { needOwnStudent, needSession } from "@/lib/auth";
import { recordRound } from "@/lib/progress";
export const POST = api<{ params: Promise<{ id: string }> }>(async (b, ctx) => {
  const s = await needSession();
  const id = await needOwnStudent((await ctx.params).id, s);
  if (b.unit != null) {
    const place = await unitPlace(String(b.unit));
    if (!place) throw new ApiError(404, "Không tìm thấy bài học.");
    if (lockOf(place.rank, place.total, s.role)) throw new ApiError(403, "Bài này chưa mở.");
  }
  return recordRound(id, { id: String(b.id), unit: b.unit ?? null, kind: String(b.kind), answers: b.answers });
});
