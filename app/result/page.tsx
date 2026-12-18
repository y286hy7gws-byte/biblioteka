import { redirect } from "next/navigation";
import { connection } from "next/server";
import LanguageSwitcher from "@/components/language-switcher";
import { currentUser } from "@/lib/account";
import { getDb } from "@/lib/db";
import { subjectName } from "@/lib/i18n";
import { resolveLanguage } from "@/lib/i18n-server";
import { requestNow } from "@/lib/request-time";

export default async function ResultPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; lang?: string | string[] }>;
}) {
  await connection();
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  const kk = lang === "kk";
  const user = await currentUser();
  if (!user) redirect(`/account?lang=${lang}`);
  const { plan: planId } = query;
  const plan = await getDb().studyPlan.findFirst({
    where: { id: planId, userId: user.id, finalAttemptId: { not: null } },
  });
  if (!plan || requestNow() < plan.finalAttemptAvailableAt.getTime())
    redirect(`/plan?lang=${lang}`);
  const [before, after] = await Promise.all([
    getDb().testAttempt.findUnique({ where: { id: plan.baselineAttemptId } }),
    getDb().testAttempt.findUnique({ where: { id: plan.finalAttemptId! } }),
  ]);
  if (!before || !after) redirect(`/plan?lang=${lang}`);
  const baseline = plan.baselineTopicScores as Record<string, { score: number; maxScore: number }>;
  const details = after.detailsJson as {
    subjects?: {
      code: string;
      name: string;
      score: number;
      maxScore: number;
    }[];
  };
  const subjects = details.subjects ?? [];
  return (
    <main lang={lang} className="mx-auto max-w-3xl px-5 py-10">
      <div className="flex justify-end">
        <LanguageSwitcher lang={lang} size="sm" />
      </div>
      <h1 className="text-3xl font-black">
        {kk ? "Нәтиже: бұрын → қазір" : "Результат: было → стало"}
      </h1>
      <p className="mt-2 text-slate-600">
        {kk ? "Балдар" : "Баллы"}: <b>{before.score}</b> → <b>{after.score}</b>
      </p>
      <div className="mt-6 overflow-hidden rounded-xl border">
        <table className="w-full text-left">
          <thead className="bg-slate-50">
            <tr>
              <th className="p-3">{kk ? "Пән" : "Предмет"}</th>
              <th className="p-3">{kk ? "Бұрын" : "Было"}</th>
              <th className="p-3">{kk ? "Қазір" : "Стало"}</th>
            </tr>
          </thead>
          <tbody>
            {subjects.map((s) => (
              <tr className="border-t" key={s.code}>
                <td className="p-3">{subjectName(s.code, lang) === s.code ? s.name : subjectName(s.code, lang)}</td>
                <td className="p-3">{baseline[s.code]?.score ?? "—"}</td>
                <td className="p-3">{s.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
