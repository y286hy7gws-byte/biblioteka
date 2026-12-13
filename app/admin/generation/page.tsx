import { notFound } from "next/navigation";
import { currentUser, isAdmin } from "@/lib/account";
import { getDb } from "@/lib/db";
import { createGenerationJob, reviewBankQuestion, runNextBatch } from "./actions";

export const instant = false;

export default async function GenerationAdminPage() {
  if (!isAdmin(await currentUser())) notFound();
  const db = getDb();
  const [topics, jobs, pending] = await Promise.all([
    db.curriculumTopic.findMany({ where: { isVerified: true, source: { verifiedAt: { not: null }, license: { not: null }, sourceText: { not: null } } }, include: { subject: true, source: true }, orderBy: [{ subject: { nameRu: "asc" } }, { titleRu: "asc" }] }),
    db.generationJob.findMany({ orderBy: { createdAt: "desc" }, take: 30, include: { questions: { select: { id: true, status: true } } } }),
    db.bankQuestion.findMany({ where: { status: "NEEDS_REVIEW" }, orderBy: { createdAt: "asc" }, take: 50, include: { subject: true, topic: true, generationJob: { select: { provider: true, model: true } } } }),
  ]);
  return <main className="mx-auto max-w-6xl space-y-8 px-5 py-10">
    <header><h1 className="text-3xl font-black">Генерация и проверка банка заданий</h1><p className="mt-2 text-slate-600">Генерация использует только подтверждённую тему и лицензированный материал. Каждую партию запускает администратор; публикация всегда требует ручной проверки.</p></header>
    <section className="rounded-2xl border bg-white p-5"><h2 className="text-xl font-bold">Новая задача</h2>{topics.length ? <form action={createGenerationJob} className="mt-4 grid gap-3 md:grid-cols-5">
      <label className="md:col-span-2">Тема и источник<select required name="topicId" className="mt-1 min-h-11 w-full rounded-lg border p-2">{topics.map(t => <option key={t.id} value={t.id}>{t.subject.nameRu} / {t.titleRu} — {t.source.title} ({t.source.version})</option>)}</select></label>
      <label>Количество<input required name="count" type="number" min="1" max="10000" defaultValue="10" className="mt-1 min-h-11 w-full rounded-lg border p-2" /></label>
      <label>Сложность<select name="difficulty" className="mt-1 min-h-11 w-full rounded-lg border p-2"><option value="EASY">Лёгкая</option><option value="MEDIUM">Средняя</option><option value="HARD">Сложная</option></select></label>
      <label>Язык задания<select name="language" className="mt-1 min-h-11 w-full rounded-lg border p-2"><option value="ru">Русский</option><option value="kk">Қазақша</option></select></label>
      <label>Лимит бюджета, USD<input required name="budget" type="number" min="0.01" max="100" step="0.01" defaultValue="1" className="mt-1 min-h-11 w-full rounded-lg border p-2" /></label>
      <button className="min-h-11 self-end rounded-lg bg-indigo-700 px-4 font-bold text-white">Поставить в очередь</button>
    </form> : <p className="mt-3 text-amber-800">Нет тем, подтверждённых источником. Добавьте спецификацию и разрешённый материал через Curriculum Engine перед генерацией.</p>}
    <p className="mt-3 text-xs text-slate-500">Постановка задачи не вызывает модель. После неё потребуется отдельный запуск каждой партии до 5 вопросов. В `.env` должны быть заданы цены токенов и настройки AI-провайдера.</p></section>
    <section className="rounded-2xl border bg-white p-5"><h2 className="text-xl font-bold">Задачи генерации</h2><div className="mt-3 divide-y">{jobs.map(job => <article key={job.id} className="py-4"><div className="flex flex-wrap justify-between gap-3"><div><b>{job.status}</b> · {job.generatedCount}/{job.requestedCount} · принято на проверку: {job.acceptedCount}<p className="text-sm text-slate-500">{job.difficulty} · {job.language} · $ {Number(job.actualCostUsd ?? 0).toFixed(4)} / $ {Number(job.maxCostUsd).toFixed(2)} · попытки {job.attempts}/{job.maxAttempts}</p>{job.error && <p className="text-sm text-rose-700">{job.error}</p>}</div>{["QUEUED", "RETRY"].includes(job.status) && <form action={runNextBatch}><input type="hidden" name="jobId" value={job.id} /><button className="min-h-10 rounded-lg bg-indigo-700 px-4 font-semibold text-white">Запустить следующую партию (до 5)</button></form>}</div></article>)}{!jobs.length && <p className="py-3 text-slate-500">Задач ещё нет.</p>}</div></section>
    <section className="rounded-2xl border bg-white p-5"><h2 className="text-xl font-bold">На редакционной проверке ({pending.length})</h2><div className="mt-4 space-y-4">{pending.map(q => {const content=q.payload as {ru?:{question?:string;options?:{id:string;text:string}[];explanation?:string};kk?:{question?:string;options?:{id:string;text:string}[];explanation?:string}};return <article key={q.id} className="rounded-xl border p-4"><p className="text-sm text-indigo-700">{q.subject.nameRu} / {q.topic.titleRu} · {q.difficulty} · источник: {q.sourceAttribution}</p><h3 className="mt-2 font-bold">{content.ru?.question}</h3><p className="mt-1 text-sm text-slate-600">Қазақша: {content.kk?.question}</p><ul className="mt-2 list-inside list-disc text-sm">{(content.ru?.options ?? []).map(o=><li key={o.id}><b>{o.id}</b> {o.text}{(q.answerKey as string[]).includes(o.id)?" ✓":""}</li>)}</ul><p className="mt-2 text-sm">Түсіндірме: {content.ru?.explanation}</p><pre className="mt-2 max-h-32 overflow-auto rounded bg-slate-50 p-2 text-xs">{JSON.stringify(q.validationReport,null,2)}</pre><div className="mt-3 flex gap-2"><form action={reviewBankQuestion}><input type="hidden" name="questionId" value={q.id}/><input type="hidden" name="decision" value="APPROVED"/><button className="rounded bg-emerald-700 px-3 py-2 text-white">Принять / опубликовать</button></form><form action={reviewBankQuestion}><input type="hidden" name="questionId" value={q.id}/><input type="hidden" name="decision" value="REJECTED"/><button className="rounded bg-rose-700 px-3 py-2 text-white">Отклонить</button></form></div></article>})}{!pending.length&&<p className="text-slate-500">Пока нет заданий на проверке.</p>}</div></section>
  </main>;
}
