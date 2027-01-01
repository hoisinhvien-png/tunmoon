import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { TrackView } from "@/components/TrackView";
import { getSession, getStudent } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "TunMoon English - Tiếng Anh vui cho bé lớp 1 - 5", template: "%s | TunMoon English" },
  description: "Học tiếng Anh miễn phí tại nhà cho học sinh tiểu học: từ vựng, flashcard, trò chơi, hội thoại và luyện nói giọng Mỹ.",
};
export const viewport: Viewport = { themeColor: "#003380" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const [s, student] = await Promise.all([getSession(), getStudent()]);
  return (
    <html lang="vi">
      <body className="flex flex-col font-sans text-slate-800 antialiased">
        <TrackView />
        <Header account={s && { name: s.name, role: s.role }} student={student} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
        <footer className="mt-10 bg-brand-dark text-white">
          <div className="mx-auto max-w-7xl space-y-1.5 px-4 py-5 text-center text-xs font-bold text-sky-50 sm:text-sm">
            <p>Copyright HT-Edu, Ms Quoc Dung, Phone: 0946582194.</p>
            <p className="font-medium text-sky-200">App miễn phí để học ở nhà. Sản phẩm độc lập, không phải của Nhà xuất bản Giáo dục Việt Nam hay Macmillan. <Link href="/quyen-rieng-tu" className="underline">Quyền riêng tư</Link></p>
          </div>
        </footer>
      </body>
    </html>
  );
}
