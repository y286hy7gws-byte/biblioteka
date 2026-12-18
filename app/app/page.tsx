import Link from "next/link";
import { Flame, Target, Award } from "lucide-react";
import { currentUser } from "@/lib/account";
import { getDb } from "@/lib/db";
import { resolveLanguage } from "@/lib/i18n-server";
import { requestNow } from "@/lib/request-time";

function currentStreak(dates: string[]) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Almaty" }).format(new Date());
  const yesterdayDate = new Date(`${today}T12:00:00+06:00`);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Almaty" }).format(
    yesterdayDate,
  );
  let streak = 0;
  const cursor = new Date(`${dates.includes(today) ? today : yesterday}T12:00:00+06:00`);
  for (const date of dates) {
    const expected = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Almaty" }).format(cursor);
    if (date !== expected) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

const copy = {
  ru: {
    cabinet: "Qadam · личный кабинет",
    hello: "Здравствуйте",
    motto: "Каждый день занятий приближает к цели.",
    trial: "Пробный период тарифа «Базовый»: осталось",
    days: "дн.",
    lastScore: "Последний пробный балл",
    goal: "Цель",
    streak: "Серия",
    continue: "Продолжить",
    achievements: "Достижения",
    daysInRow: "дней подряд",
    cards: [
      ["/app/training", "Тренировка", "Выберите предмет и решите задания"],
      ["/app/progress", "Прогресс", "Результаты и темы для повторения"],
      ["/app/referrals", "Пригласить друга", "Код и вознаграждения"],
    ],
  },
  kk: {
    cabinet: "Qadam · жеке кабинет",
    hello: "Сәлеметсіз бе",
    motto: "Күн сайынғы жаттығу мақсатқа жақындатады.",
    trial: "«Базалық» тарифінің сынақ кезеңі: қалды",
    days: "күн",
    lastScore: "Соңғы сынақ балы",
    goal: "Мақсат",
    streak: "Серия",
    continue: "Жалғастыру",
    achievements: "Жетістіктер",
    daysInRow: "күн қатарынан",
    cards: [
      ["/app/training", "Жаттығу", "Пәнді таңдап, тапсырмаларды орындаңыз"],
      ["/app/progress", "Үлгерім", "Нәтижелер мен қайталауға арналған тақырыптар"],
      ["/app/referrals", "Досыңды шақыр", "Код және сыйақылар"],
    ],
  },
};

export const instant = false;

export default async function HomePage() {
  const user = await currentUser();
  if (!user) return null;
  const lang = await resolveLanguage();
  const t = copy[lang];
  const db = getDb();
  const [attempt, days, achievements] = await Promise.all([
    db.testAttempt.findFirst({ where: { userId: user.id }, orderBy: { finishedAt: "desc" } }),
    db.studyDay.findMany({ where: { userId: user.id }, orderBy: { date: "desc" }, take: 30 }),
    db.achievement.findMany({ where: { userId: user.id }, orderBy: { earnedAt: "asc" } }),
  ]);
  const streak = currentStreak(days.map((d) => d.date));
  const trialDays = user.trialEndsAt
    ? Math.max(0, Math.ceil((user.trialEndsAt.getTime() - requestNow()) / 86400000))
    : 0;
  return (
    <>
      <header className="mb-7">
        <p className="text-sm font-semibold text-indigo-700">{t.cabinet}</p>
        <h1 className="mt-1 text-3xl font-black">
          {t.hello}, {user.name.split(" ")[0]}!
        </h1>
        <p className="mt-2 text-slate-500">{t.motto}</p>
      </header>
      {trialDays > 0 && (
        <div className="mb-5 rounded-xl border border-indigo-200 bg-indigo-50 p-4 font-semibold text-indigo-900">
          {t.trial} {trialDays} {t.days}
        </div>
      )}
      <section className="rounded-3xl bg-indigo-700 p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-sm text-indigo-200">{t.lastScore}</p>
            <p className="mt-2 text-5xl font-black">
              {attempt ? attempt.score : "—"}
              <span className="ml-2 text-lg font-semibold text-indigo-200">
                / {attempt?.maxScore ?? 140}
              </span>
            </p>
            <div className="mt-5 flex flex-wrap gap-4 text-sm">
              <span className="inline-flex items-center gap-2">
                <Target size={17} /> {t.goal}: {user.goalScore}
              </span>
              <span className="inline-flex items-center gap-2">
                <Flame size={17} /> {t.streak}: {streak} {t.days}
              </span>
            </div>
          </div>
          <Link
            href="/app/training"
            className="rounded-xl bg-white px-5 py-3 font-bold text-indigo-700"
          >
            {t.continue}
          </Link>
        </div>
      </section>
      <section className="mt-6 rounded-2xl border bg-white p-5">
        <h2 className="flex items-center gap-2 font-bold">
          <Award size={18} /> {t.achievements}
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {[3, 7, 30].map((n) => {
            const earned = achievements.some((a) => a.code === `streak_${n}`);
            return (
              <span
                key={n}
                className={`rounded-full px-3 py-2 text-sm font-semibold ${earned ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-500"}`}
              >
                {earned ? "✓ " : ""}
                {n} {t.daysInRow}
              </span>
            );
          })}
        </div>
      </section>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {t.cards.map(([href, title, description]) => (
          <Link key={href} href={href} className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="font-bold">{title}</p>
            <p className="mt-1 text-sm text-slate-500">{description}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
