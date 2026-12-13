import Link from "next/link";
import { Flame, Target } from "lucide-react";
import { currentUser } from "@/lib/account";
import { getDb } from "@/lib/db";

export const instant = false;

export default async function HomePage() {
  const user = await currentUser();
  if (!user) return null;
  const db = getDb();
  const [attempt, answers] = await Promise.all([
    db.testAttempt.findFirst({ where: { userId: user.id }, orderBy: { finishedAt: "desc" } }),
    db.answerAttempt.findMany({ where: { userId: user.id }, select: { createdAt: true }, orderBy: { createdAt: "desc" }, take: 300 }),
  ]);
  const days = new Set(answers.map((a) => a.createdAt.toLocaleDateString("en-CA", { timeZone: "Asia/Almaty" })));
  let streak = 0; const cursor = new Date();
  while (days.has(cursor.toLocaleDateString("en-CA", { timeZone: "Asia/Almaty" }))) { streak++; cursor.setDate(cursor.getDate() - 1); }
  return <><div className="mb-7"><p className="text-sm font-semibold text-indigo-700">Qadam · Жеке кабинет</p><h1 className="mt-1 text-3xl font-black tracking-tight">Сәлем, {user.name.split(" ")[0]}!</h1><p className="mt-2 text-slate-500">Бүгінгі шағын қадам — үлкен нәтиже.</p></div>
    <section className="rounded-3xl bg-indigo-700 p-6 text-white sm:p-8"><div className="flex flex-wrap items-start justify-between gap-6"><div><p className="text-sm text-indigo-200">Соңғы пробник балы · Последний балл</p><p className="mt-2 text-5xl font-black">{attempt ? `${attempt.score}` : "—"}<span className="ml-2 text-lg font-semibold text-indigo-200">/ {attempt?.maxScore ?? 140}</span></p><div className="mt-5 flex flex-wrap gap-4 text-sm"><span className="inline-flex items-center gap-2"><Target size={17}/> Мақсат · Цель: {user.goalScore}</span><span className="inline-flex items-center gap-2"><Flame size={17}/> Серия · Серия: {streak} күн</span></div></div><Link href="/app/training" className="rounded-xl bg-white px-5 py-3 font-bold text-indigo-700">Жалғастыру · Продолжить</Link></div></section>
    <div className="mt-6 grid gap-4 sm:grid-cols-2"><Link href="/app/training" className="rounded-2xl border border-slate-200 bg-white p-5"><p className="font-bold">Тренировка · Жаттығу</p><p className="mt-1 text-sm text-slate-500">Тема бойынша 10 сұрақ</p></Link><Link href="/app/progress" className="rounded-2xl border border-slate-200 bg-white p-5"><p className="font-bold">Прогресс · Үлгерім</p><p className="mt-1 text-sm text-slate-500">Динамика результатов и слабые темы</p></Link></div></>;
}
