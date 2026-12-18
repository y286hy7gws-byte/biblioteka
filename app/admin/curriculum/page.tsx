import { notFound } from "next/navigation";
import LanguageSwitcher from "@/components/language-switcher";
import { currentUser, isAdmin } from "@/lib/account";
import { getDb } from "@/lib/db";
import { resolveLanguage } from "@/lib/i18n-server";
import { createCurriculumSource, createCurriculumTopic } from "./actions";

export const instant = false;

type Props = {
  searchParams: Promise<{ lang?: string | string[] }>;
};

export default async function CurriculumAdminPage({ searchParams }: Props) {
  if (!isAdmin(await currentUser())) notFound();
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  const kk = lang === "kk";
  const db = getDb();
  const [subjects, sources, topics] = await Promise.all([
    db.subject.findMany({ orderBy: { nameRu: "asc" } }),
    db.curriculumSource.findMany({ orderBy: { createdAt: "desc" } }),
    db.curriculumTopic.findMany({
      include: { subject: true, source: true, parent: true },
      orderBy: { titleRu: "asc" },
    }),
  ]);
  const field = "mt-1 min-h-11 w-full rounded-lg border border-slate-300 p-2";
  return (
    <main lang={lang} className="mx-auto max-w-5xl space-y-8 px-5 py-10">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-black">Curriculum Engine</h1>
        <LanguageSwitcher lang={lang} size="sm" />
      </div>
      <p className="text-slate-600">
        {kk
          ? "Құрылымды ресми құжат немесе рұқсат етілген оқу көзі бойынша енгізіңіз. Расталмаған жазбалар генераторға қолжетімсіз."
          : "Вносите структуру по официальному документу или разрешённому учебному источнику. Неподтверждённые записи не доступны генератору."}
      </p>
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="text-xl font-bold">
          {kk ? "Дереккөз және рұқсат етілген үзінді" : "Источник и разрешённый фрагмент"}
        </h2>
        <form action={createCurriculumSource} className="mt-3 grid gap-3 md:grid-cols-2">
          <label>
            {kk ? "Атауы" : "Название"}
            <input required name="title" className={field} />
          </label>
          <label>
            {kk ? "Баспа / орган" : "Издатель / орган"}
            <input required name="publisher" className={field} />
          </label>
          <label>
            {kk ? "Нұсқа / жыл" : "Версия / год"}
            <input required name="version" className={field} />
          </label>
          <label>
            {kk ? "Лицензия" : "Лицензия"}
            <input
              required
              name="license"
              placeholder={kk ? "Лицензия немесе рұқсат шарттары" : "Лицензия или условия разрешения"}
              className={field}
            />
          </label>
          <label className="md:col-span-2">
            URL ({kk ? "міндетті емес" : "необязательно"})
            <input name="url" type="url" className={field} />
          </label>
          <label className="md:col-span-2">
            {kk ? "Пайдалануға рұқсат етілген мәтін" : "Текст, разрешённый для использования"}
            <textarea
              required
              name="sourceText"
              minLength={50}
              maxLength={100000}
              rows={5}
              className={field}
            />
          </label>
          <label className="md:col-span-2 flex items-center gap-2">
            <input type="checkbox" name="verified" value="yes" />
            {kk
              ? "Мен дереккөздің лицензиясы мен дұрыстығын тексердім"
              : "Я проверил лицензию и точность источника"}
          </label>
          <button className="rounded-lg bg-indigo-700 px-4 py-3 font-bold text-white">
            {kk ? "Дереккөзді сақтау" : "Сохранить источник"}
          </button>
        </form>
      </section>
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="text-xl font-bold">{kk ? "Тақырып / ішкі тақырып" : "Тема / подтема"}</h2>
        {sources.length && subjects.length ? (
          <form action={createCurriculumTopic} className="mt-3 grid gap-3 md:grid-cols-2">
            <label>
              {kk ? "Пән" : "Предмет"}
              <select name="subjectId" className={field}>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {kk ? s.nameKk : s.nameRu} · {s.code}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {kk ? "Дереккөз" : "Источник"}
              <select name="sourceId" className={field}>
                {sources.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} ({s.version})
                    {s.verifiedAt
                      ? kk
                        ? " · расталған"
                        : " · подтверждён"
                      : kk
                        ? " · тексеруді қажет етеді"
                        : " · требует проверки"}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {kk ? "Аталық тақырып" : "Родительская тема"}
              <select name="parentId" className={field}>
                <option value="">{kk ? "Жоғарғы деңгей" : "Верхний уровень"}</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {kk ? t.titleKk || t.titleRu : t.titleRu}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {kk ? "Спецификациядағы код" : "Код в спецификации"}
              <input name="externalCode" className={field} />
            </label>
            <label>
              {kk ? "Атауы RU" : "Название RU"}
              <input required name="titleRu" className={field} />
            </label>
            <label>
              {kk ? "Атауы KK" : "Название KK"}
              <input required name="titleKk" className={field} />
            </label>
            <label className="md:col-span-2">
              {kk
                ? "Мақсатты құзыреттер (әр жолға біреуден)"
                : "Целевые компетенции (по одной на строку)"}
              <textarea name="competencies" rows={4} className={field} />
            </label>
            <label className="md:col-span-2 flex items-center gap-2">
              <input type="checkbox" name="verified" value="yes" />
              {kk
                ? "Тақырып пен құзыреттер көрсетілген дереккөзбен салыстырылды"
                : "Тема и компетенции сверены с указанным источником"}
            </label>
            <button className="rounded-lg bg-indigo-700 px-4 py-3 font-bold text-white">
              {kk ? "Тақырыпты сақтау" : "Сохранить тему"}
            </button>
          </form>
        ) : (
          <p className="mt-3 text-amber-800">
            {kk
              ? "Алдымен дереккөздер мен пәндерді қосыңыз."
              : "Сначала добавьте источники и предметы."}
          </p>
        )}
      </section>
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="text-xl font-bold">Curriculum ({topics.length})</h2>
        <ul className="mt-3 divide-y">
          {topics.map((t) => (
            <li key={t.id} className="py-3">
              <b>
                {kk ? t.subject.nameKk : t.subject.nameRu} · {kk ? t.titleKk : t.titleRu}
              </b>
              <p className="text-sm text-slate-600">
                {t.parent
                  ? `${kk ? "Ішкі тақырып" : "Подтема"}: ${kk ? t.parent.titleKk || t.parent.titleRu : t.parent.titleRu} · `
                  : ""}
                {t.source.title} ({t.source.version}) ·{" "}
                {t.isVerified && t.source.verifiedAt
                  ? kk
                    ? "генерацияға дайын"
                    : "готово для генерации"
                  : kk
                    ? "расталмаған"
                    : "не подтверждено"}
              </p>
              <p className="text-sm">
                {kk ? "Құзыреттер" : "Компетенции"}:{" "}
                {(t.competencies as string[]).join("; ") || (kk ? "берілмеген" : "не заданы")}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
