import { api } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { countView } from "@/lib/traffic";
export const POST = api(async (b, _c, req) => {
  const s = await getSession();
  if (s && s.role !== "parent") return { ok: true }; // không đếm giáo viên và quản trị
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  await countView(String(b.path ?? "").slice(0, 100), !!s, ip, (req.headers.get("user-agent") ?? "").slice(0, 300));
});
