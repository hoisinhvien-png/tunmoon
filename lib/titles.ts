/** Danh hiệu theo tổng sao bé đã đạt. `from` là số sao ít nhất để có danh hiệu; trên 250 sao là English Master. */
export const TITLES = [
  { from: 50, name: "Beginner Star" },
  { from: 80, name: "Happy Star" },
  { from: 100, name: "Bright Star" },
  { from: 150, name: "Super Star" },
  { from: 200, name: "Champion" },
  { from: 250, name: "Diamond Star" },
  { from: 251, name: "English Master" },
] as const;

/** Danh hiệu đang có, danh hiệu kế tiếp và phần trăm đường đi tới đó. */
export function titleOf(stars: number) {
  const at = TITLES.findLastIndex((t) => stars >= t.from);
  const now = TITLES[at] ?? null;
  const next = TITLES[at + 1] ?? null;
  const start = now?.from ?? 0;
  return { now, next, percent: next ? Math.floor(((stars - start) / (next.from - start)) * 100) : 100 };
}
