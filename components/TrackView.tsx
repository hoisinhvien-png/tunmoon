"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
/** Báo một lượt xem trang. Máy chủ chỉ cộng số đếm chung. */
export function TrackView() {
  const path = usePathname();
  useEffect(() => {
    void fetch("/api/luot-xem", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ path }) }).catch(() => {});
  }, [path]);
  return null;
}
