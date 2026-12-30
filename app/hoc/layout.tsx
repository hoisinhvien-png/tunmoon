import { StudyTime } from "@/components/StudyTime";
import { getStudent } from "@/lib/auth";
export default async function Layout({ children }: { children: React.ReactNode }) {
  const s = await getStudent();
  if (!s) return children;
  return <StudyTime key={`${s.id}-${s.sessionLimit}-${s.dailyLimit}`} student={s.id} sessionMin={s.sessionLimit} dailyMin={s.dailyLimit}>{children}</StudyTime>;
}
