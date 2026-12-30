export const ACTIVITIES = [
  { kind: "tu-moi", title: "Từ mới", desc: "Nhìn hình, nghe và đọc theo", icon: "ui-book", color: "bg-blue-50 border-blue-100" },
  { kind: "van-dieu", title: "Vần điệu", desc: "Tập âm và đọc theo nhịp", icon: "ui-music", color: "bg-violet-50 border-violet-100" },
  { kind: "flashcard", title: "Flashcard", desc: "Lật thẻ để nhớ từ", icon: "ui-cards", color: "bg-indigo-50 border-indigo-100" },
  { kind: "nghe-chon", title: "Nghe và chọn hình", desc: "Nghe từ, chạm đúng hình", icon: "ui-ear", color: "bg-emerald-50 border-emerald-100" },
  { kind: "noi-tu", title: "Nối từ với hình", desc: "Ghép từ và hình thành đôi", icon: "ui-puzzle", color: "bg-lime-50 border-lime-100" },
  { kind: "hoi-thoai", title: "Hội thoại", desc: "Nghe và đóng vai", icon: "ui-speech", color: "bg-amber-50 border-amber-100" },
  { kind: "luyen-noi", title: "Luyện nói", desc: "Nghe mẫu rồi nói theo", icon: "ui-mic", color: "bg-sky-50 border-sky-200" },
  { kind: "bai-tap", title: "Bài tập", desc: "Ôn lại cả bài", icon: "ui-memo", color: "bg-rose-50 border-rose-100" },
] as const;
export const KINDS: string[] = ACTIVITIES.map((a) => a.kind);

export const GRADE_STYLES: Record<number, { idle: string; active: string }> = {
  1: { idle: "bg-sky-100 text-sky-800 border-sky-200 hover:bg-sky-200", active: "bg-sky-600 text-white border-sky-700 shadow-md scale-105" },
  2: { idle: "bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-200", active: "bg-amber-600 text-white border-amber-700 shadow-md scale-105" },
  3: { idle: "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-200", active: "bg-emerald-600 text-white border-emerald-700 shadow-md scale-105" },
  4: { idle: "bg-rose-100 text-rose-800 border-rose-200 hover:bg-rose-200", active: "bg-rose-600 text-white border-rose-700 shadow-md scale-105" },
  5: { idle: "bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-200", active: "bg-purple-600 text-white border-purple-700 shadow-md scale-105" },
};
export const POLICY_VERSION = "2026-12";
