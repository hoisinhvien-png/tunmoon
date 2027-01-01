import type { ReactNode } from "react";
import { Icon } from "@/components/Pic";
import { titleOf } from "@/lib/titles";

type UnitName = { number: number; title: string };
type Props = {
  grade: number; earned: number; rank: number; total: number;
  finished: number; units: number; last?: UnitName; current?: UnitName & { done: number; of: number };
};
/** Tiến độ, thứ hạng trong khối và danh hiệu của bé, đặt trong khung chào ở trang chủ. */
export function Standing({ grade, earned, rank, total, finished, units, last, current }: Props) {
  const { now, next, percent } = titleOf(earned);
  return (
    <ul aria-label="Thành tích của bé" className="mt-4 grid gap-2 md:grid-cols-3 md:gap-3">
      <Tile icon="ui-book" label="Tiến độ học tập" main={`Đã xong ${finished}/${units} bài`} bar={units ? (finished / units) * 100 : 0}>
        {last && <>Mới xong Unit {last.number}{current ? ". " : <>: <span lang="en">{last.title}</span></>}</>}
        {current && <>Unit {current.number}: {current.done}/{current.of} hoạt động</>}
      </Tile>
      <Tile icon="ui-trophy" label={`Xếp hạng khối lớp ${grade}`} main={earned ? `Hạng ${rank}/${total} bạn` : "Chưa có hạng"}>
        {!earned ? "Học một hoạt động để có hạng nhé!" : rank === 1 ? "Bé đang dẫn đầu khối. Giỏi quá!" : "Học thêm mỗi ngày để lên hạng nhé!"}
      </Tile>
      <Tile icon="ui-star" label="Danh hiệu" main={now ? <span lang="en">{now.name}</span> : "Chưa có danh hiệu"} bar={percent}>
        Đã đạt {earned} sao. {next ? <>Thêm {next.from - earned} sao: <span lang="en">{next.name}</span></> : "Danh hiệu cao nhất!"}
      </Tile>
    </ul>
  );
}

function Tile({ icon, label, main, bar, children }: { icon: string; label: string; main: ReactNode; bar?: number; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-white bg-white/80 px-3 py-2.5 shadow-sm">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50"><Icon name={icon} className="h-7 w-7" /></span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <p className="text-xs font-extrabold text-brand-sky">{label}</p>
          <p className="text-base leading-tight font-black text-brand-dark">{main}</p>
        </div>
        {bar !== undefined && <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sky-100"><div className="h-full rounded-full bg-amber-400" style={{ width: `${bar}%` }} /></div>}
        <p className="mt-1 text-xs leading-snug font-semibold text-slate-600">{children}</p>
      </div>
    </li>
  );
}
