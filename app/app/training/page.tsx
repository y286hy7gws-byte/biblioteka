import { currentUser, hasSubscription } from "@/lib/account";
import { getDb } from "@/lib/db";
import { resolveLanguage } from "@/lib/i18n-server";
import { parquetSubjectByCode } from "@/lib/parquet-import";
import Training from "./training";

export default async function TrainingPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  const db = getDb();
  const [subjectRows, countRows, user] = await Promise.all([
    db.subject.findMany({
      orderBy: { nameRu: "asc" },
      select: { id: true, code: true, nameRu: true, nameKk: true },
    }),
    db.question.groupBy({
      by: ["subjectId"],
      where: { topic: { not: "Без темы" } },
      _count: { _all: true },
    }),
    currentUser(),
  ]);
  const subscriptionActive = hasSubscription(user);
  const counts = new Map(countRows.map((row) => [row.subjectId, row._count._all] as const));
  const subjects = subjectRows
    .map((subject) => {
      const count = counts.get(subject.id) ?? 0;
      return {
        id: subject.id,
        nameRu: subject.nameRu,
        nameKk: subject.nameKk,
        available: Boolean(parquetSubjectByCode[subject.code]) && count > 0,
        count,
      };
    })
    .sort((a, b) => {
      if (a.available !== b.available) return a.available ? -1 : 1;
      return a.nameRu.localeCompare(b.nameRu);
    });
  const kk = lang === "kk";
  return (
    <>
      <h1 className="text-3xl font-black">{kk ? "Жаттығу" : "Тренировка"}</h1>
      <p className="mt-2 text-slate-500">
        {kk ? "Пәнді таңдап, 10 сұрақты орындаңыз." : "Выберите предмет и выполните 10 вопросов."}
      </p>
      <Training lang={lang} subjects={subjects} subscriptionActive={subscriptionActive} />
    </>
  );
}

export const instant = false;
