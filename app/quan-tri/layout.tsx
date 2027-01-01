import { notFound } from "next/navigation";
import { AdminTabs } from "@/components/quan-tri/AdminTabs";
import { getSession } from "@/lib/auth";
export default async function Layout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!s || s.role === "parent") notFound();
  return <div className="space-y-5">{s.role === "admin" && <AdminTabs />}{children}</div>;
}
