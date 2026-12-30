import { ApiError } from "./api";
export function parseContact(raw: unknown): { email: string | null; phone: string | null; value: string } {
  const v = String(raw ?? "").trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 150) return { email: v.toLowerCase(), phone: null, value: v.toLowerCase() };
  const p = v.replace(/[\s.()-]/g, "").replace(/^\+?84/, "0");
  if (/^0\d{9}$/.test(p)) return { email: null, phone: p, value: p };
  throw new ApiError(400, "Vui lòng nhập đúng email hoặc số điện thoại 10 số.");
}
export function needText(v: unknown, max: number, label: string) {
  const s = String(v ?? "").trim();
  if (!s || s.length > max) throw new ApiError(400, `Vui lòng nhập ${label} (tối đa ${max} ký tự).`);
  return s;
}
export function needPassword(v: unknown) {
  const s = String(v ?? "");
  if (s.length < 8 || new TextEncoder().encode(s).length > 72) throw new ApiError(400, "Mật khẩu cần từ 8 ký tự (tối đa 72).");
  return s;
}
export function needPin(v: unknown) {
  const s = String(v ?? "");
  if (!/^\d{4}$/.test(s)) throw new ApiError(400, "Mã PIN gồm đúng 4 chữ số.");
  return s;
}
