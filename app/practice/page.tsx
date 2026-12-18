import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { currentUser, hasSubscription } from "@/lib/account";
import { getDb } from "@/lib/db";
import { resolveLanguage } from "@/lib/i18n-server";
import { parquetSubjectByCode } from "@/lib/parquet-import";
import { toPracticeQuestion, type PracticeMistake, type PracticeSubject } from "@/lib/practice";
import PracticeView from "./practice-view";

type Props = {
  searchParams: Promise<{ tab?: string | string[]; lang?: string | string[] }>;
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const lang = await resolveLanguage(first(query.lang));
  return { title: lang === "kk" ? "Жаттығу және қателер · Qadam" : "Тренажёр и ошибки · Qadam" };
}

async function Content({ searchParams }: Props) {
  await connection();
  const query = await searchParams;
  const lang = await resolveLanguage(first(query.lang));
  const user = await currentUser();
  if (!user) redirect(`/account?returnTo=%2Fpractice&lang=${lang}`);
  const db = getDb();
  const [subjectRows, countRows, attempts] = await Promise.all([
    db.subject.findMany({
      orderBy: { nameRu: "asc" },
      select: { id: true, code: true, nameRu: true, nameKk: true },
    }),
    db.question.groupBy({
      by: ["subjectId"],
      where: { topic: { not: "Без темы" } },
      _count: { _all: true },
    }),
    db.answerAttempt.findMany({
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
    }),
  ]);

  const countsBySubject = new Map(
    countRows.map((row) => [row.subjectId, row._count._all] as const),
  );
  const subjects: PracticeSubject[] = subjectRows
    .map((subject) => {
      const count = countsBySubject.get(subject.id) ?? 0;
      return {
        id: subject.id,
        code: subject.code,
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

  const seen = new Set<string>();
  const mistakes: PracticeMistake[] = [];
  for (const attempt of attempts) {
    const question = attempt.question;
    if (seen.has(question.id)) continue;
    seen.add(question.id);
    if (attempt.correct) continue;
    const parsed = toPracticeQuestion(
      question,
      question.subjectId,
      lang === "kk" ? question.subject.nameKk : question.subject.nameRu,
      lang,
    );
    if (parsed.options.length === 0 || parsed.correct.length === 0) continue;
    mistakes.push({
      ...parsed,
      wrongAt: attempt.createdAt.toISOString(),
    });
    if (mistakes.length >= 30) break;
  }

  return (
    <PracticeView
      subjects={subjects}
      initialMistakes={mistakes}
      initialTab={first(query.tab) === "mistakes" ? "mistakes" : "topics"}
      initialLang={lang}
      userName={user.name}
      subscription={{ active: hasSubscription(user) }}
    />
  );
}

export default function PracticePage(props: Props) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto mt-16 h-48 max-w-3xl animate-pulse rounded-2xl bg-indigo-50" />
      }
    >
      <Content {...props} />
    </Suspense>
  );
}

export const instant = false;
