import { api, ApiError } from "@/lib/api";
import { needAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
const whole = (v: unknown, max: number, label: string) => {
  if (typeof v !== "number" || !Number.isInteger(v) || v < 1 || v > max) throw new ApiError(400, `${label} phải là số nguyên từ 1 đến ${max}.`);
  return v;
};
export const PUT = api(async (b) => {
  const s = await needAdmin();
  const value = { guestUnits: whole(b.guestUnits, 21, "Số bài học thử"), accountPercent: whole(b.accountPercent, 100, "Tỉ lệ bài") };
  await q(`INSERT INTO app_settings (key, value, updated_by) VALUES ('levels', $1, $2)
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now()`, [JSON.stringify(value), s.accountId]);
});
