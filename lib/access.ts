import "server-only";
import { notFound, redirect } from "next/navigation";
import { getSession, getStudent } from "./auth";
import { getUnit } from "./content";
/** Khách học thử Unit 1; các bài khác cần tài khoản miễn phí. */
export async function openUnit(id: string) {
  const [unit, session, student] = await Promise.all([getUnit(id), getSession(), getStudent()]);
  if (!unit) notFound();
  if (session && !student) redirect("/ho-so");
  return { unit, student, locked: !session && unit.number !== 1 };
}
