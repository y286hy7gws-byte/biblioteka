import Link from "next/link";
import { currentUser } from "@/lib/account";
import { getDb } from "@/lib/db";
import { localizeTopic } from "@/lib/i18n";
import { resolveLanguage } from "@/lib/i18n-server";

export default async function Progress() {
  const user = await currentUser();
  if (!user) return null;
  const lang = await resolveLanguage();
  const kk = lang === "kk";
  const rows = await getDb().answerAttempt.findMany({
    where: { userId: user.id },
    include: { question: { select: { topic: true, subject: { select: { nameRu: true } } } } },
  });
  const topics = new Map<string, { name: string; total: number; correct: number }>();
  for (const a of rows) {
    const name = a.question.topic;
    const row = topics.get(name) ?? { name, total: 0, correct: 0 };
    row.total++;
    if (a.correct) row.correct++;
    topics.set(name, row);
  }
  const weak = [...topics.values()]
    .filter((x) => x.total > 0)
    .sort((a, b) => a.correct / a.total - b.correct / b.total)
    .slice(0, 3);
  return (
    <>
      <h1 className="text-3xl font-black">{kk ? "Үлгерім" : "Прогресс"}</h1>
      <p className="mt-2 text-slate-500">
        {kk ? "Білімді бекіту керек тақырыптар" : "Темы, где стоит закрепить знания"}
      </p>
      <div className="mt-6 space-y-3">
        {weak.map((t) => (
          <article key={t.name} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex justify-between font-bold">
              <span>{localizeTopic(t.name, lang)}</span>
              <span>{Math.round((t.correct / t.total) * 100)}%</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full bg-rose-500"
                style={{ width: `${(t.correct / t.total) * 100}%` }}
              />
            </div>
          </article>
        ))}
      </div>
      {weak.length > 0 && (
        <Link
          href={`/app/training?topic=${encodeURIComponent(weak[0].name)}&lang=${lang}`}
          className="mt-5 inline-flex rounded-xl bg-indigo-700 px-5 py-3 font-bold text-white"
        >
          {kk ? "Жаттығу" : "Тренировать"}
        </Link>
      )}
      {!rows.length && (
        <p className="mt-5 rounded-2xl bg-white p-5 text-slate-500">
          {kk
            ? "Прогресті көру үшін тапсырмаларды орындаңыз."
            : "Решайте задания, чтобы увидеть прогресс."}
        </p>
      )}
    </>
  );
}

export const instant = false;
