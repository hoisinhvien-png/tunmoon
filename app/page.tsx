import Link from "next/link";
import { GradePicker } from "@/components/GradePicker";
import { Mascot } from "@/components/Mascot";
import { Icon } from "@/components/Pic";
import { getSession, getStudent } from "@/lib/auth";
import { KINDS } from "@/lib/activities";
import { doneKinds, gradeCounts, listUnits } from "@/lib/content";

export default async function Home() {
  const [counts, student, session] = await Promise.all([gradeCounts(), getStudent(), getSession()]);
  const grade = student && counts[student.grade] ? student.grade : 1;
  const [units, done] = await Promise.all([listUnits(grade), student ? doneKinds(student.id) : {}]);
  // Bài đang học: bài đầu tiên chưa xong hết các hoạt động
  const cur = units.find((u) => (((done as Record<string, string[]>)[u.id])?.length ?? 0) < KINDS.length) ?? units[0];
  const to = (k: string) => (cur ? `/hoc/${cur.id}/${k}` : "/lop/1");
  const cards = [
    { href: `/lop/${grade}`, icon: "ui-book", box: "bg-blue-50 border-blue-100", t: "Từ vựng theo bài", d: "Học từ theo từng Unit của chương trình lớp, có hình minh họa dễ nhớ và giọng đọc Mỹ.", a: "Chọn bài học" },
    { href: to("flashcard"), icon: "ui-cards", box: "bg-indigo-50 border-indigo-100", t: "Flashcard ôn tập", d: "Lật thẻ để nhớ từ nhanh, kèm hình ảnh và âm thanh. Bé chạm để lật thẻ ngay!", a: "Lật thẻ" },
    { href: to("luyen-noi"), icon: "ui-mic", box: "bg-sky-50 border-sky-200", t: "Luyện nói", d: "Nghe mẫu rồi nói theo. Máy cho bé biết đã nghe ra những từ nào.", a: "Luyện nói" },
    { href: to("nghe-chon"), icon: "ui-game", box: "bg-emerald-50 border-emerald-100", t: "Chơi mà học", d: "Nghe chọn hình, nối từ với hình, giúp bé nhớ từ lâu mà không bị chán.", a: "Chơi ngay" },
    { href: to("hoi-thoai"), icon: "ui-headphone", box: "bg-amber-50 border-amber-100", t: "Hội thoại và nghe chậm", d: "Đóng vai nhân vật theo bài học, có chế độ nghe chậm với bạn rùa.", a: "Nghe hội thoại" },
    { href: "/so-tay", icon: "ui-notebook", box: "bg-rose-50 border-rose-100", t: "Sổ tay từ khó và Cửa hàng Sao", d: "Tự động lưu từ cần ôn và đổi sao lấy phụ kiện xinh xắn cho bạn TunMoon.", a: "Mở sổ tay" },
  ];
  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-3xl border border-sky-200/80 bg-linear-to-br from-sky-100 via-blue-50 to-indigo-100 p-6 shadow-card sm:p-8 lg:p-12">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 text-center lg:col-span-7 lg:text-left">
            <p className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/90 px-3.5 py-1.5 text-xs font-extrabold text-brand-sky shadow-sm sm:text-sm">📚 Theo khung <span className="text-brand-dark">Global Success</span></p>
            <h1 className="text-4xl leading-tight font-black tracking-tight text-brand-dark lg:text-5xl">{student ? <>Chào {student.name}!</> : <>TunMoon <span className="text-brand-primary">English</span></>}</h1>
            <p className="mx-auto max-w-xl text-base font-semibold text-slate-600 sm:text-lg lg:mx-0">{student && cur ? <>Mình học tiếp Unit {cur.number}: <span lang="en">{cur.title}</span> nhé!</> : "Học tiếng Anh thật vui và miễn phí tại nhà cho bé tiểu học: từ vựng, flashcard, trò chơi, hội thoại và luyện nói mỗi ngày."}</p>
            {student && cur ? <Link href={`/hoc/${cur.id}`} className="btn-main w-full sm:w-auto">🚀 Học tiếp Unit {cur.number}</Link> : <GradePicker start={grade} counts={counts} />}
            {session && !student && <Link href="/ho-so" className="btn-soft">Chọn hồ sơ của bé</Link>}
          </div>
          <div className="flex justify-center lg:col-span-5">
            <div className="relative flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72 lg:h-80 lg:w-80">
              <div className="absolute inset-4 rounded-full bg-linear-to-tr from-amber-200/60 via-sky-200/50 to-white/80 blur-xl" />
              {["top-4 left-6 h-7 w-7", "top-12 right-4 h-5 w-5", "bottom-12 left-4 h-6 w-6", "right-8 bottom-14 h-8 w-8"].map((c, i) => <span key={c} className={`absolute animate-twinkle ${c}`} style={{ animationDelay: `${i * 0.5}s` }}><Icon name="ui-star" className="h-full w-full" /></span>)}
              <Mascot outfit={student?.outfit} className="relative h-60 w-60 animate-float drop-shadow-xl sm:h-64 sm:w-64" />
            </div>
          </div>
        </div>
      </section>
      <section className="space-y-6">
        <div><h2 className="text-2xl font-black text-brand-dark sm:text-3xl">Khám phá góc học tập của bé</h2><p className="font-medium text-slate-600">Chọn một hoạt động để luyện tiếng Anh cùng bạn TunMoon nhé!</p></div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => (
            <Link key={c.t} href={c.href} className="group flex flex-col gap-4 rounded-3xl border border-sky-100 bg-white p-6 shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover">
              <span className={`flex h-14 w-14 items-center justify-center rounded-2xl border transition-transform group-hover:scale-110 ${c.box}`}><Icon name={c.icon} className="h-9 w-9" /></span>
              <span><span className="block text-xl font-black text-brand-dark">{c.t}</span><span className="mt-1.5 block text-sm leading-relaxed font-medium text-slate-600">{c.d}</span></span>
              <span className="mt-auto text-sm font-extrabold text-brand-primary">{c.a} →</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
