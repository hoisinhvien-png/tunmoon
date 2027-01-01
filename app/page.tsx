import Link from "next/link";
import { GradePicker } from "@/components/GradePicker";
import { Mascot } from "@/components/Mascot";
import { Icon } from "@/components/Pic";
import { Standing } from "@/components/Standing";
import { getSession, getStudent } from "@/lib/auth";
import { getLevels, lockOf } from "@/lib/access";
import { ACTIVITIES, KINDS } from "@/lib/activities";
import { doneKinds, gradeCounts, listUnits } from "@/lib/content";
import { finishedUnits, getStanding } from "@/lib/standing";

export default async function Home() {
  const [counts, student, session, levels] = await Promise.all([gradeCounts(), getStudent(), getSession(), getLevels()]);
  const grade = student && counts[student.grade] ? student.grade : 1;
  const [units, done, standing, finishedIds] = await Promise.all([
    listUnits(grade), student ? doneKinds(student.id) : {}, student && getStanding(student.id, student.grade), student ? finishedUnits(student.id) : []]);
  // Bài đang học: bài đang mở đầu tiên chưa xong hết các hoạt động
  const role = session?.role ?? null;
  const open = units.filter((u, i) => !lockOf(i + 1, units.length, role, levels, u.access));
  const cur = open.find((u) => (((done as Record<string, string[]>)[u.id])?.length ?? 0) < KINDS.length) ?? open[0];
  const curDone = (cur && (done as Record<string, string[]>)[cur.id]?.length) || 0;
  // Bài đã xong vẫn được tính nếu sau đó quản trị khóa lại
  const finished = finishedIds.flatMap((id) => units.find((u) => u.id === id) ?? []);
  const reach = new Set([...open, ...finished]).size;
  const learn = [
    { href: `/lop/${grade}`, icon: "ui-backpack", box: "bg-blue-50 border-blue-100", t: "Chọn bài học", d: "Xem mọi bài của từng lớp và chọn bài bé thích.", a: "Xem bài học", lock: false },
    ...ACTIVITIES.map((a) => ({ href: cur ? `/hoc/${cur.id}/${a.kind}` : "/lop/1", icon: a.icon as string, box: a.color as string, t: a.title as string, d: `${a.desc}.`, a: "Vào học", lock: false })),
  ];
  const mine = [
    { href: "/hoc/on-tap", icon: "ui-trophy", box: "bg-emerald-50 border-emerald-100", t: "Ôn từ mỗi ngày", d: "TunMoon nhắc lại đúng từ, đúng ngày để bé nhớ lâu.", a: "Ôn từ", lock: !session },
    { href: "/so-tay", icon: "ui-notebook", box: "bg-rose-50 border-rose-100", t: "Sổ tay từ khó", d: "Từ bé làm sai tự vào sổ tay để ôn lại.", a: "Mở sổ tay", lock: !session },
    { href: "/cua-hang", icon: "ui-shop", box: "bg-amber-50 border-amber-100", t: "Cửa hàng Sao", d: "Đổi sao lấy phụ kiện xinh xắn cho bạn TunMoon.", a: "Vào cửa hàng", lock: !session },
    { href: "/phu-huynh", icon: "ui-home", box: "bg-indigo-50 border-indigo-100", t: "Góc Phụ huynh", d: "Bố mẹ xem kết quả học và đặt giới hạn thời gian.", a: "Vào góc phụ huynh", lock: !session },
  ];
  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-3xl border border-sky-200/80 bg-linear-to-r from-sky-100 via-blue-50 to-indigo-100 p-4 shadow-card sm:p-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:gap-x-5">
          <div className="relative shrink-0">
            <div className="absolute inset-1 rounded-full bg-amber-200/60 blur-lg" />
            {["-top-1 left-0 h-4 w-4", "top-2 -right-1 h-3.5 w-3.5", "right-0 bottom-1 h-4 w-4"].map((c, i) => <span key={c} className={`absolute animate-twinkle ${c}`} style={{ animationDelay: `${i * 0.5}s` }}><Icon name="ui-star" className="h-full w-full" /></span>)}
            <Mascot outfit={student?.outfit} className="relative h-20 w-20 animate-float drop-shadow-lg sm:h-24 sm:w-24" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-brand-sky">Theo khung Global Success</p>
            <h1 className="text-2xl leading-tight font-black tracking-tight text-brand-dark sm:text-3xl">{student ? <>Chào {student.name}!</> : <>TunMoon <span className="text-brand-primary">English</span></>}</h1>
            <p className="mt-0.5 text-sm font-semibold text-slate-600 sm:text-base">{student && cur ? <>Mình học tiếp Unit {cur.number}: <span lang="en">{cur.title}</span> nhé!</> : "Học tiếng Anh thật vui và miễn phí tại nhà cho bé tiểu học."}</p>
          </div>
          {student && cur ? <Link href={`/hoc/${cur.id}`} className="btn-main w-full sm:w-auto">🚀 Học tiếp Unit {cur.number}</Link>
            : session && !student ? <Link href="/ho-so" className="btn-main w-full sm:w-auto">Chọn hồ sơ của bé</Link> : null}
        </div>
        {student && standing ? (
          <Standing grade={student.grade} {...standing} finished={finished.length} units={reach} last={finished[0]}
            current={cur && curDone < KINDS.length ? { number: cur.number, title: cur.title, done: curDone, of: KINDS.length } : undefined} />
        ) : <div className="mt-4"><GradePicker start={grade} counts={counts} /></div>}
      </section>
      <Cards title="Khám phá góc học tập của bé" text={cur ? `Các hoạt động dưới đây mở bài Unit ${cur.number}: ${cur.title}.` : "Chọn một hoạt động để luyện tiếng Anh cùng bạn TunMoon nhé!"} cards={learn} />
      <Cards title="Theo dõi và phần thưởng" text={session ? "Ôn đúng lúc, đổi sao và xem kết quả của bé." : "Các phần này cần tài khoản miễn phí để lưu kết quả của bé."} cards={mine} />
      {!session && (
        <section className="flex flex-col items-center gap-4 rounded-3xl border border-sky-200 bg-sky-50 p-6 text-center sm:flex-row sm:text-left">
          <p className="flex-1 font-semibold text-sky-950">Khách học thử <strong>{levels.guestUnits} bài đầu</strong> của mỗi lớp. Có tài khoản miễn phí, bé học được tới <strong>{levels.accountPercent}% số bài</strong> của mỗi lớp.</p>
          <div className="flex flex-wrap justify-center gap-3"><Link href="/dang-ky" className="btn-main">Tạo tài khoản miễn phí</Link><Link href="/dang-nhap" className="btn-soft">Đăng nhập</Link></div>
        </section>
      )}
    </div>
  );
}

type Card = { href: string; icon: string; box: string; t: string; d: string; a: string; lock: boolean };
function Cards({ title, text, cards }: { title: string; text: string; cards: Card[] }) {
  return (
    <section className="space-y-6">
      <div><h2 className="text-2xl font-black text-brand-dark sm:text-3xl">{title}</h2><p className="font-medium text-slate-600">{text}</p></div>
      <div className={`grid grid-cols-2 gap-3 sm:gap-5 ${cards.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {cards.map((c) => (
          <Link key={c.t} href={c.href} className="group relative flex flex-col gap-3 rounded-3xl border border-sky-100 bg-white p-4 sm:gap-4 sm:p-6 shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover">
            {c.lock && <span className="absolute top-4 right-4 inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-extrabold text-slate-700"><Icon name="ui-lock" className="h-4 w-4" /><span className="sr-only sm:not-sr-only">Cần đăng nhập</span></span>}
            <span className={`flex h-14 w-14 items-center justify-center rounded-2xl border transition-transform group-hover:scale-110 ${c.box}`}><Icon name={c.icon} className="h-9 w-9" /></span>
            <span><span className="block text-lg leading-snug font-black text-brand-dark sm:text-xl">{c.t}</span><span className="mt-1.5 block text-sm leading-relaxed font-medium text-slate-600">{c.d}</span></span>
            <span className="mt-auto text-sm font-extrabold text-brand-primary">{c.a} →</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
