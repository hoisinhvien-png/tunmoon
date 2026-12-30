import type { Metadata } from "next";
import { ParentPanel, type Report } from "@/components/ParentPanel";
import { Locked } from "@/components/Locked";
import { PinGate } from "@/components/forms";
import { KINDS } from "@/lib/activities";
import { getSession, listStudents } from "@/lib/auth";
import { doneKinds } from "@/lib/content";
import { q, TODAY } from "@/lib/db";
export const metadata: Metadata = { title: "Góc Phụ huynh" };
export default async function Page() {
  const s = await getSession();
  if (!s) return <Locked title="Góc Phụ huynh" text="Bố mẹ xem số phút học, từ bé hay sai và đặt giới hạn thời gian. Cần tài khoản miễn phí để lưu kết quả của bé." />;
  if (!s.parentOpen) return <PinGate />;
  const list = await listStudents(s.accountId);
  const reports: Report[] = await Promise.all(list.map(async (p) => {
    const [[c], days, weak, done] = await Promise.all([
      q("SELECT count(*)::int AS met, count(*) FILTER (WHERE status = 'mastered')::int AS known FROM vocab_progress WHERE student_id = $1", [p.id]),
      q(`SELECT to_char(d, 'DD/MM') AS day, coalesce(l.duration_seconds, 0) AS sec FROM generate_series(${TODAY} - 6, ${TODAY}, interval '1 day') d
         LEFT JOIN study_logs l ON l.study_date = d::date AND l.student_id = $1 ORDER BY d`, [p.id]),
      q(`SELECT v.word, v.meaning_vi AS meaning, p.wrong_count AS wrong FROM vocab_progress p JOIN vocabularies v ON v.id = p.vocab_id
         WHERE p.student_id = $1 AND p.status = 'review' ORDER BY p.wrong_count DESC, v.word LIMIT 12`, [p.id]),
      doneKinds(p.id),
    ]);
    return { ...p, known: c.known, met: c.met, days, weak, weekSeconds: days.reduce((a, d) => a + d.sec, 0), todaySeconds: days[6].sec, unitsDone: Object.values(done).filter((k) => KINDS.every((x) => k.includes(x))).length };
  }));
  return <ParentPanel reports={reports} role={s.role} />;
}
