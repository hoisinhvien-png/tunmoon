"use client";
import { useRouter } from "next/navigation";
import { call } from "./client";
import { Err, useSubmit } from "./forms";
export function ReviewButtons({ id, published, reviewed }: { id: string; published: boolean; reviewed: boolean }) {
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  const go = (action: string) => void run(async () => { await call(`/api/admin/units/${id}`, "PATCH", { action }); router.refresh(); });
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {!(reviewed && published) && <button disabled={busy} onClick={() => go("approve")} className="btn-main">Duyệt và phát hành</button>}
        {published && <button disabled={busy} onClick={() => go("hide")} className="btn-soft">Ẩn bài này</button>}
      </div>
      <Err>{error}</Err>
    </div>
  );
}
