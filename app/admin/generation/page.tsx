import { notFound } from "next/navigation";
import LanguageSwitcher from "@/components/language-switcher";
import { currentUser, isAdmin } from "@/lib/account";
import { getDb } from "@/lib/db";
import { resolveLanguage } from "@/lib/i18n-server";
import { createGenerationJob, reviewBankQuestion, runNextBatch } from "./actions";

export const instant = false;

type Props = {
  searchParams: Promise<{ lang?: string | string[] }>;
};

export default async function GenerationAdminPage({ searchParams }: Props) {
  if (!isAdmin(await currentUser())) notFound();
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  const kk = lang === "kk";
  const db = getDb();
  const [topics, jobs, pending] = await Promise.all([
    db.curriculumTopic.findMany({
      where: {
        isVerified: true,
        source: { verifiedAt: { not: null }, license: { not: null }, sourceText: { not: null } },
      },
      include: { subject: true, source: true },
      orderBy: [{ subject: { nameRu: "asc" } }, { titleRu: "asc" }],
    }),
    db.generationJob.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { questions: { select: { id: true, status: true } } },
    }),
    db.bankQuestion.findMany({
      where: { status: "NEEDS_REVIEW" },
      orderBy: { createdAt: "asc" },
      take: 50,
      include: {
        subject: true,
        topic: true,
        generationJob: { select: { provider: true, model: true } },
      },
    }),
  ]);
  const field = "mt-1 min-h-11 w-full rounded-lg border p-2";
  return (
    <main lang={lang} className="mx-auto max-w-6xl space-y-8 px-5 py-10">
      <header>
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-3xl font-black">
            {kk ? "Тапсырмалар банкін генерациялау және тексеру" : "Генерация и проверка банка заданий"}
          </h1>
          <LanguageSwitcher lang={lang} size="sm" />
        </div>
        <p className="mt-2 text-slate-600">
          {kk
            ? "Генерация тек расталған тақырып пен лицензияланған материалды пайдаланады. Әр партияны әкімші іске қосады; жариялау әрқашан қолмен тексеруді талап етеді."
            : "Генерация использует только подтверждённую тему и лицензированный материал. Каждую партию запускает администратор; публикация всегда требует ручной проверки."}
        </p>
      </header>
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="text-xl font-bold">{kk ? "Жаңа тапсырма" : "Новая задача"}</h2>
        {topics.length ? (
          <form action={createGenerationJob} className="mt-4 grid gap-3 md:grid-cols-5">
            <label className="md:col-span-2">
              {kk ? "Тақырып және дереккөз" : "Тема и источник"}
              <select required name="topicId" className={field}>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {kk ? t.subject.nameKk : t.subject.nameRu} /{" "}
                    {kk ? t.titleKk || t.titleRu : t.titleRu} — {t.source.title} ({t.source.version})
                  </option>
                ))}
              </select>
            </label>
            <label>
              {kk ? "Саны" : "Количество"}
              <input
                required
                name="count"
                type="number"
                min="1"
                max="10000"
                defaultValue="10"
                className={field}
              />
            </label>
            <label>
              {kk ? "Қиындығы" : "Сложность"}
              <select name="difficulty" className={field}>
                <option value="EASY">{kk ? "Оңай" : "Лёгкая"}</option>
                <option value="MEDIUM">{kk ? "Орташа" : "Средняя"}</option>
                <option value="HARD">{kk ? "Қиын" : "Сложная"}</option>
              </select>
            </label>
            <label>
              {kk ? "Тапсырма тілі" : "Язык задания"}
              <select name="language" className={field}>
                <option value="ru">{kk ? "Орыс тілі" : "Русский"}</option>
                <option value="kk">Қазақша</option>
              </select>
            </label>
            <label>
              {kk ? "Бюджет шегі, USD" : "Лимит бюджета, USD"}
              <input
                required
                name="budget"
                type="number"
                min="0.01"
                max="100"
                step="0.01"
                defaultValue="1"
                className={field}
              />
            </label>
            <button className="min-h-11 self-end rounded-lg bg-indigo-700 px-4 font-bold text-white">
              {kk ? "Кезекке қою" : "Поставить в очередь"}
            </button>
          </form>
        ) : (
          <p className="mt-3 text-amber-800">
            {kk
              ? "Дереккөзбен расталған тақырыптар жоқ. Генерация алдында Curriculum Engine арқылы спецификация мен рұқсат етілген материал қосыңыз."
              : "Нет тем, подтверждённых источником. Добавьте спецификацию и разрешённый материал через Curriculum Engine перед генерацией."}
          </p>
        )}
        <p className="mt-3 text-xs text-slate-500">
          {kk
            ? "Тапсырма қою модельді шақырмайды. Содан кейін әр партияны 5 сұраққа дейін бөлек іске қосу керек. `.env` ішінде токен бағалары мен AI-провайдер баптаулары болуы тиіс."
            : "Постановка задачи не вызывает модель. После неё потребуется отдельный запуск каждой партии до 5 вопросов. В `.env` должны быть заданы цены токенов и настройки AI-провайдера."}
        </p>
      </section>
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="text-xl font-bold">{kk ? "Генерация тапсырмалары" : "Задачи генерации"}</h2>
        <div className="mt-3 divide-y">
          {jobs.map((job) => (
            <article key={job.id} className="py-4">
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <b>{job.status}</b> · {job.generatedCount}/{job.requestedCount} ·{" "}
                  {kk ? "тексеруге қабылданды" : "принято на проверку"}: {job.acceptedCount}
                  <p className="text-sm text-slate-500">
                    {job.difficulty} · {job.language} · ${" "}
                    {Number(job.actualCostUsd ?? 0).toFixed(4)} / ${" "}
                    {Number(job.maxCostUsd).toFixed(2)} ·{" "}
                    {kk ? "талпыныстар" : "попытки"} {job.attempts}/{job.maxAttempts}
                  </p>
                  {job.error && <p className="text-sm text-rose-700">{job.error}</p>}
                </div>
                {["QUEUED", "RETRY"].includes(job.status) && (
                  <form action={runNextBatch}>
                    <input type="hidden" name="jobId" value={job.id} />
                    <button className="min-h-10 rounded-lg bg-indigo-700 px-4 font-semibold text-white">
                      {kk
                        ? "Келесі партияны іске қосу (5-ке дейін)"
                        : "Запустить следующую партию (до 5)"}
                    </button>
                  </form>
                )}
              </div>
            </article>
          ))}
          {!jobs.length && (
            <p className="py-3 text-slate-500">
              {kk ? "Әзірге тапсырмалар жоқ." : "Задач ещё нет."}
            </p>
          )}
        </div>
      </section>
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="text-xl font-bold">
          {kk ? "Редакциялық тексеруде" : "На редакционной проверке"} ({pending.length})
        </h2>
        <div className="mt-4 space-y-4">
          {pending.map((q) => {
            const content = q.payload as {
              ru?: {
                question?: string;
                options?: { id: string; text: string }[];
                explanation?: string;
              };
              kk?: {
                question?: string;
                options?: { id: string; text: string }[];
                explanation?: string;
              };
            };
            const shown = kk ? content.kk : content.ru;
            const other = kk ? content.ru : content.kk;
            return (
              <article key={q.id} className="rounded-xl border p-4">
                <p className="text-sm text-indigo-700">
                  {kk ? q.subject.nameKk : q.subject.nameRu} /{" "}
                  {kk ? q.topic.titleKk || q.topic.titleRu : q.topic.titleRu} · {q.difficulty} ·{" "}
                  {kk ? "дереккөз" : "источник"}: {q.sourceAttribution}
                </p>
                <h3 className="mt-2 font-bold">{shown?.question}</h3>
                <p className="mt-1 text-sm text-slate-600">
                  {kk ? "Орысша" : "Қазақша"}: {other?.question}
                </p>
                <ul className="mt-2 list-inside list-disc text-sm">
                  {(shown?.options ?? []).map((o) => (
                    <li key={o.id}>
                      <b>{o.id}</b> {o.text}
                      {(q.answerKey as string[]).includes(o.id) ? " ✓" : ""}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-sm">
                  {kk ? "Түсіндірме" : "Түсіндірме"}: {shown?.explanation}
                </p>
                <pre className="mt-2 max-h-32 overflow-auto rounded bg-slate-50 p-2 text-xs">
                  {JSON.stringify(q.validationReport, null, 2)}
                </pre>
                <div className="mt-3 flex gap-2">
                  <form action={reviewBankQuestion}>
                    <input type="hidden" name="questionId" value={q.id} />
                    <input type="hidden" name="decision" value="APPROVED" />
                    <button className="rounded bg-emerald-700 px-3 py-2 text-white">
                      {kk ? "Қабылдау / жариялау" : "Принять / опубликовать"}
                    </button>
                  </form>
                  <form action={reviewBankQuestion}>
                    <input type="hidden" name="questionId" value={q.id} />
                    <input type="hidden" name="decision" value="REJECTED" />
                    <button className="rounded bg-rose-700 px-3 py-2 text-white">
                      {kk ? "Қабылдамау" : "Отклонить"}
                    </button>
                  </form>
                </div>
              </article>
            );
          })}
          {!pending.length && (
            <p className="text-slate-500">
              {kk ? "Әзірге тексеруде тапсырма жоқ." : "Пока нет заданий на проверке."}
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
