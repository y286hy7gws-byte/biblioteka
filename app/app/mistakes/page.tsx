import Link from "next/link";
import { currentUser } from "@/lib/account";
import { getDb } from "@/lib/db";
import { localizeTopic } from "@/lib/i18n";
import { resolveLanguage } from "@/lib/i18n-server";
import { toPracticeQuestion, type PracticeMistake } from "@/lib/practice";

export default async function Mistakes() {
  const user = await currentUser();
  if (!user) return null;
  const lang = await resolveLanguage();
  const kk = lang === "kk";

  const attempts = await getDb().answerAttempt.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 500,
    select: {
      correct: true,
      createdAt: true,
      question: {
        select: {
          id: true,
          subjectId: true,
          topic: true,
          type: true,
          textRu: true,
          textKk: true,
          optionsRu: true,
          optionsKk: true,
          correctOptionIds: true,
          explanationRu: true,
          explanationKk: true,
          subject: { select: { nameRu: true, nameKk: true } },
        },
      },
    },
  });

  const seen = new Set<string>();
  const rows: PracticeMistake[] = [];
  for (const attempt of attempts) {
    const question = attempt.question;
    if (seen.has(question.id)) continue;
    seen.add(question.id);
    if (attempt.correct) continue;
    const parsed = toPracticeQuestion(
      question,
      question.subjectId,
      kk ? question.subject.nameKk : question.subject.nameRu,
      lang,
    );
    if (parsed.options.length === 0 || parsed.correct.length === 0) continue;
    rows.push({ ...parsed, wrongAt: attempt.createdAt.toISOString() });
    if (rows.length >= 30) break;
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black">{kk ? "Қателер" : "Ошибки"}</h1>
          <p className="mt-2 text-slate-500">
            {kk
              ? "Соңғы талпыныста қате жауап берілген сұрақтар"
              : "Вопросы, в которых последняя попытка была неверной"}
          </p>
        </div>
        {rows.length > 0 && (
          <Link
            href="/practice?tab=mistakes"
            className="inline-flex min-h-12 items-center rounded-xl bg-indigo-700 px-5 font-bold text-white transition hover:bg-indigo-800"
          >
            {kk ? "Қателерді қайталау" : "Повторить ошибки"} ({rows.length})
          </Link>
        )}
      </div>
      <div className="mt-6 space-y-3">
        {rows.map((item) => (
          <article
            key={item.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
          >
            <p className="text-xs font-semibold text-indigo-700">
              {item.subjectName} · {localizeTopic(item.topic, lang)}
            </p>
            <p className="mt-2 font-semibold leading-relaxed text-slate-900">{item.text}</p>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-bold text-indigo-700 hover:underline">
                {kk ? "Дұрыс жауапты көрсету" : "Показать правильный ответ"}
              </summary>
              <ul className="mt-3 grid gap-1.5 text-sm">
                {item.options.map((option) => (
                  <li
                    key={option.id}
                    className={`rounded-lg px-3 py-2 ${
                      item.correct.includes(option.id)
                        ? "bg-emerald-50 font-semibold text-emerald-900"
                        : "bg-slate-50 text-slate-600"
                    }`}
                  >
                    {option.text}
                  </li>
                ))}
              </ul>
              {item.explanation && (
                <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                  {item.explanation}
                </p>
              )}
            </details>
          </article>
        ))}
        {!rows.length && (
          <p className="rounded-2xl bg-white p-5 text-slate-500">
            {kk ? "Қате әлі жоқ" : "Ошибок пока нет"}
          </p>
        )}
      </div>
      {rows.length > 0 && (
        <Link
          href="/practice?tab=mistakes"
          className="mt-5 inline-flex rounded-xl bg-indigo-700 px-5 py-3 font-bold text-white transition hover:bg-indigo-800"
        >
          {kk ? "Қателерді жаттықтырғышта қайталау" : "Повторить ошибки в тренажёре"}
        </Link>
      )}
    </>
  );
}

export const instant = false;
