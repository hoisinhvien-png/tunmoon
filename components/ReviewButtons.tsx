"use client";
import { useRouter } from "next/navigation";
import { call } from "./client";
import { Err, useSubmit } from "./forms";
export function ReviewButtons({ id, published, reviewed, canPublish }: { id: string; published: boolean; reviewed: boolean; canPublish: boolean }) {
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  const go = (action: string) => void run(async () => { await call(`/api/admin/units/${id}`, "PATCH", { action }); router.refresh(); });
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {!(reviewed && published) && <button disabled={busy || !canPublish} onClick={() => go("approve")} className="btn-main">Duyệt và phát hành</button>}
        {published && <button disabled={busy} onClick={() => go("hide")} className="btn-soft">Ẩn bài này</button>}
      </div>
      {!canPublish && <p className="font-semibold text-slate-600">Lớp này chưa có đủ hình và giọng đọc nên chưa phát hành được.</p>}
      <Err>{error}</Err>
    </div>
  );
}
