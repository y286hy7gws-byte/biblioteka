import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowLeft, BookOpen, CircleCheck, CircleX, LockKeyhole, Trophy } from "lucide-react";
import LanguageSwitcher from "@/components/language-switcher";
import { currentUser, hasSubscription } from "@/lib/account";
import { attemptOwners } from "@/lib/attempt-access";
import { findDemoAttempt } from "@/lib/demo-attempts";
import { demoPaymentsEnabled, demoSubscriptionUntil } from "@/lib/demo-subscription";
import { getDb } from "@/lib/db";
import { LANG_COOKIE, localizeTopic, normalizeLanguage, subjectName, type Language } from "@/lib/i18n";
import { resolveLanguage } from "@/lib/i18n-server";
import { readReview } from "@/lib/review";
import { guestCookie, isGuestId } from "@/lib/test-data";
import { isRecord, mandatorySubjects } from "@/lib/test";
import SubscriptionDialog from "./subscription-dialog";
import ExplainButton from "./explain-button";

type Props = {
  params: Promise<{ attemptId: string }>;
  searchParams: Promise<{ lang?: string | string[] }>;
};

type LocalizedOption = { id: string; text: string };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  return { title: lang === "kk" ? "Нәтиже · Qadam" : "Результат · Qadam" };
}

function parseOptions(value: unknown): LocalizedOption[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (
      isRecord(item) &&
      typeof item.id === "string" &&
      typeof item.text === "string"
    )
      return [{ id: item.id, text: item.text }];
    return [];
  });
}

function optionLabels(ids: string[], options: LocalizedOption[]) {
  return ids
    .flatMap((id) => options.filter((option) => option.id === id).map((option) => option.text))
    .join(", ");
}

const copy = {
  ru: {
    back: "На главную",
    result: "Результат пробника",
    score: "Балл по шкале ЕНТ",
    raw: "Фактические баллы за вариант",
    converted: "Пересчёт на шкалу 140 по доле набранных баллов.",
    subjects: "По предметам",
    review: "Разбор ошибок",
    perfect: "Все ответы верны.",
    selected: "Ваш ответ",
    solution: "Правильный ответ",
    explanation: "Объяснение",
    empty: "Нет ответа",
    locked: "Открой полный разбор всех ошибок и доступ ко всем вариантам — от 3 990 ₸/мес",
    remaining: (count: number) => `Закрытых разборов: ${count}`,
    variants: "Варианты для ваших предметов",
  },
  kk: {
    back: "Басты бетке",
    result: "Сынақ нәтижесі",
    score: "ҰБТ шкаласы бойынша балл",
    raw: "Нұсқа бойынша жиналған балл",
    converted: "Жиналған балл үлесіне қарай 140 балдық шкалаға ауыстырылды.",
    subjects: "Пәндер бойынша",
    review: "Қателерді талдау",
    perfect: "Барлық жауап дұрыс.",
    selected: "Сіздің жауабыңыз",
    solution: "Дұрыс жауап",
    explanation: "Түсіндірме",
    empty: "Жауап берілмеді",
    locked: "Барлық қатенің толық талдауын және барлық нұсқаны аш — айына 3 990 ₸-ден бастап",
    remaining: (count: number) => `Жабық талдаулар: ${count}`,
    variants: "Пәндеріңізге арналған нұсқалар",
  },
};

async function ResultContent({ params, searchParams }: Props) {
  await connection();
  const [{ attemptId }, query, jar, user] = await Promise.all([
    params,
    searchParams,
    cookies(),
    currentUser(),
  ]);
  const guest = jar.get(guestCookie)?.value;
  const queryLang = Array.isArray(query.lang) ? query.lang[0] : query.lang;
  const cookieLang = jar.get(LANG_COOKIE)?.value;
  const fallbackLang = normalizeLanguage(
    queryLang === "kk" || queryLang === "ru" ? queryLang : cookieLang,
  );
  const fallbackKk = fallbackLang === "kk";
  const owners = attemptOwners(user, guest);
  let attempt = null;
  let loadFailed = false;

  if (isGuestId(attemptId) && owners.length > 0) {
    try {
      attempt = await getDb().testAttempt.findFirst({
        where: { id: attemptId, OR: owners },
        select: {
          score: true,
          maxScore: true,
          detailsJson: true,
          p1SubjectCode: true,
          p2SubjectCode: true,
        },
      });
    } catch (error) {
      console.error("Failed to load test result", error);
      loadFailed = true;
    }
  }

  if (
    !attempt &&
    !process.env.DATABASE_URL &&
    process.env.NODE_ENV === "development" &&
    isGuestId(guest)
  ) {
    const demoAttempt = findDemoAttempt(attemptId);
    if (demoAttempt?.guestSessionId === guest) attempt = demoAttempt;
  }

  if (!attempt) {
    return (
      <main id="main" lang={fallbackLang} className="mx-auto max-w-xl px-5 py-20">
        <h1 className="text-2xl font-bold">
          {loadFailed
            ? fallbackKk
              ? "Нәтижені жүктеу мүмкін болмады"
              : "Не удалось загрузить результат"
            : fallbackKk
              ? "Нәтиже қолжетімсіз"
              : "Результат недоступен"}
        </h1>
        <Link
          href={`/?lang=${fallbackLang}`}
          className="mt-5 inline-block font-semibold text-indigo-700 hover:underline"
        >
          {fallbackKk ? "Басты бетке" : "На главную"}
        </Link>
      </main>
    );
  }

  const details = isRecord(attempt.detailsJson) ? attempt.detailsJson : {};
  const lang: Language =
    queryLang === "kk" || queryLang === "ru"
      ? queryLang
      : cookieLang === "kk" || cookieLang === "ru"
        ? cookieLang
        : details.lang === "kk"
          ? "kk"
          : "ru";
  const t = copy[lang];
  const rawReview = readReview(details.subjects);
  const questionIds = rawReview.flatMap((subject) =>
    subject.questions.map((question) => question.id),
  );
  let questionRows: {
    id: string;
    topic: string;
    textRu: string;
    textKk: string;
    optionsRu: unknown;
    optionsKk: unknown;
    explanationRu: string | null;
    explanationKk: string | null;
  }[] = [];
  if (process.env.DATABASE_URL && questionIds.length) {
    try {
      questionRows = await getDb().question.findMany({
        where: { id: { in: questionIds } },
        select: {
          id: true,
          topic: true,
          textRu: true,
          textKk: true,
          optionsRu: true,
          optionsKk: true,
          explanationRu: true,
          explanationKk: true,
        },
      });
    } catch (error) {
      console.error("Failed to load question review content", error);
    }
  }
  const localizedById = new Map(
    questionRows.map((row) => {
      const ruOptions = parseOptions(row.optionsRu);
      const kkOptions = parseOptions(row.optionsKk);
      const options = lang === "kk" ? (kkOptions.length ? kkOptions : ruOptions) : ruOptions.length ? ruOptions : kkOptions;
      const text =
        lang === "kk" ? row.textKk || row.textRu : row.textRu || row.textKk;
      const explanation =
        lang === "kk"
          ? row.explanationKk ?? row.explanationRu
          : row.explanationRu ?? row.explanationKk;
      return [row.id, { text, options, explanation, topic: row.topic }] as const;
    }),
  );
  const review = rawReview.map((subject) => {
    const localizedSubjectName = subjectName(subject.code, lang);
    return {
      ...subject,
      name: localizedSubjectName === subject.code ? subject.name : localizedSubjectName,
      questions: subject.questions.map((question) => {
        const localized = localizedById.get(question.id);
        if (!localized) return question;
        return {
          ...question,
          text: localized.text || question.text,
          response: optionLabels(question.selected, localized.options) || question.response,
          solution: optionLabels(question.correct, localized.options) || question.solution,
          explanation: localized.explanation ?? question.explanation,
        };
      }),
    };
  });
  const mistakes = review.flatMap(({ name, questions }) =>
    questions
      .filter((question) => question.earned < question.maxScore)
      .map((question) => ({ ...question, subject: name })),
  );
  const topicById = new Map(questionRows.map((question) => [question.id, question.topic]));
  const topicStats = new Map<string, { total: number; correct: number }>();
  for (const subject of review)
    for (const question of subject.questions) {
      const topic =
        topicById.get(question.id) ?? (lang === "kk" ? "Тақырыпсыз" : "Без темы");
      const stats = topicStats.get(topic) ?? { total: 0, correct: 0 };
      stats.total += 1;
      if (question.earned >= question.maxScore) stats.correct += 1;
      topicStats.set(topic, stats);
    }
  const weakTopics = [...topicStats]
    .sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total)
    .slice(0, 3);
  const demo = demoPaymentsEnabled();
  const demoUntil = demo ? await demoSubscriptionUntil() : null;
  const subscription = hasSubscription(user) || demoUntil !== null;
  const visible = subscription ? mistakes : mistakes.slice(0, 3);
  const locked = subscription ? 0 : Math.max(0, mistakes.length - 3);
  const officialMax = 140;
  const scaled = attempt.maxScore > 0 ? (attempt.score / attempt.maxScore) * officialMax : 0;
  const officialScore = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(scaled);
  const selectedCodes = [...mandatorySubjects, attempt.p1SubjectCode, attempt.p2SubjectCode];
  let variants: { id: string; titleRu: string; titleKk: string }[] = [];
  if (subscription && process.env.DATABASE_URL) {
    try {
      variants = await getDb().variant.findMany({
        where: {
          AND: selectedCodes.map((code) => ({ questions: { some: { subject: { code } } } })),
        },
        select: { id: true, titleRu: true, titleKk: true },
        orderBy: { createdAt: "desc" },
      });
    } catch (error) {
      console.error("Failed to load subscriber variants", error);
    }
  }
  const testQuery = new URLSearchParams({
    lang,
    p1: attempt.p1SubjectCode,
    p2: attempt.p2SubjectCode,
  });

  return (
    <main id="main" lang={lang} className="mx-auto max-w-4xl px-5 py-8 sm:py-12">
      <div className="flex items-center justify-between gap-3">
        <Link
          href={`/?lang=${lang}`}
          className="inline-flex items-center gap-2 text-sm font-bold text-indigo-700 hover:underline"
        >
          <ArrowLeft size={17} />
          {t.back}
        </Link>
        <LanguageSwitcher lang={lang} size="sm" />
      </div>
      <section className="mt-4 rounded-3xl border border-indigo-100 bg-linear-to-br from-white to-indigo-50 p-6 sm:p-9">
        <div className="grid size-12 place-items-center rounded-xl bg-indigo-600 text-white">
          <Trophy size={24} />
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">{t.result}</h1>
        <p className="mt-4 text-sm font-semibold text-slate-600">{t.score}</p>
        <p className="mt-1 text-5xl font-extrabold tracking-tight text-indigo-700">
          {officialScore}{" "}
          <span className="text-2xl font-semibold text-slate-500">/ {officialMax}</span>
        </p>
        {attempt.maxScore !== officialMax && (
          <p className="mt-3 text-sm text-slate-700">
            <span className="block font-semibold">
              {t.raw} — {attempt.score} / {attempt.maxScore}.
            </span>
            {t.converted}
          </p>
        )}
      </section>

      {weakTopics.length > 0 && (
        <section className="mt-7 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:p-6">
          <h2 className="text-xl font-bold">
            {lang === "kk" ? "Әлсіз тақырыптар" : "Слабые темы"}
          </h2>
          <ul className="mt-3 space-y-2">
            {weakTopics.map(([topic, stats]) => (
              <li key={topic} className="flex justify-between gap-3 text-sm">
                <span>{localizeTopic(topic, lang)}</span>
                <b>{Math.round((stats.correct / stats.total) * 100)}%</b>
              </li>
            ))}
          </ul>
          <Link
            href={`/app/training?topic=${encodeURIComponent(weakTopics[0][0])}&lang=${lang}`}
            className="mt-4 inline-flex rounded-xl bg-indigo-700 px-5 py-3 text-sm font-bold text-white"
          >
            {lang === "kk" ? "Жаттығу" : "Тренировать"}
          </Link>
        </section>
      )}

      {review.length > 0 && (
        <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-xl font-bold">{t.subjects}</h2>
          <ul className="mt-4 grid gap-4">
            {review.map(({ name, score, maxScore }) => (
              <li key={name}>
                <div className="mb-1.5 flex justify-between gap-3 text-sm font-semibold">
                  <span>{name}</span>
                  <span className="shrink-0 text-indigo-700">
                    {score} / {maxScore}
                  </span>
                </div>
                <progress
                  aria-label={name}
                  max={maxScore || 1}
                  value={score}
                  className="block h-2 w-full overflow-hidden rounded-full bg-indigo-100 [&::-webkit-progress-bar]:bg-indigo-100 [&::-webkit-progress-value]:bg-emerald-600 [&::-moz-progress-bar]:bg-emerald-600"
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="text-xl font-bold">{t.review}</h2>
        {mistakes.length === 0 && review.length > 0 && (
          <p className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
            <CircleCheck size={19} />
            {t.perfect}
          </p>
        )}
        <ol className="mt-4 grid gap-3">
          {visible.map((question) => (
            <li
              key={question.id}
              className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-rose-700">
                <CircleX aria-hidden="true" size={17} />
                {question.subject}
                <span className="ml-auto shrink-0">
                  {question.earned} / {question.maxScore}
                </span>
              </div>
              <h3 className="mt-2 font-bold wrap-break-word">{question.text}</h3>
              <dl className="mt-3 grid gap-2 text-sm">
                <div>
                  <dt className="font-semibold text-slate-700">{t.selected}</dt>
                  <dd>{question.response || t.empty}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-emerald-800">{t.solution}</dt>
                  <dd>{question.solution}</dd>
                </div>
                {question.explanation && (
                  <div>
                    <dt className="font-semibold text-slate-700">{t.explanation}</dt>
                    <dd className="mt-0.5 leading-6 whitespace-pre-wrap">{question.explanation}</dd>
                  </div>
                )}
              </dl>
              {user ? (
                <ExplainButton attemptId={attemptId} questionId={question.id} lang={lang} />
              ) : (
                <Link
                  href={`/account?returnTo=/results/${attemptId}&lang=${lang}`}
                  className="mt-3 inline-block text-sm font-semibold text-indigo-700 hover:underline"
                >
                  {lang === "kk" ? "ЖИ талдауы үшін кіріңіз" : "Войти, чтобы получить ИИ-разбор"}
                </Link>
              )}
            </li>
          ))}
        </ol>
        {locked > 0 && (
          <div className="relative mt-4 overflow-hidden rounded-2xl border border-indigo-100 bg-indigo-50/40">
            <ol
              aria-hidden="true"
              className="pointer-events-none grid gap-3 p-4 select-none blur-sm"
            >
              {mistakes.slice(3).map(({ id }) => (
                <li
                  key={id}
                  className="grid min-h-24 gap-2 rounded-xl border border-indigo-100 bg-white p-4 first:mt-32 sm:first:mt-24"
                >
                  <span className="h-3 w-3/4 rounded-full bg-slate-300" />
                  <span className="h-2 w-1/2 rounded-full bg-indigo-200" />
                  <span className="h-2 w-2/3 rounded-full bg-slate-200" />
                </li>
              ))}
            </ol>
            <div className="absolute inset-x-0 top-0 flex justify-center bg-linear-to-b from-indigo-50 via-indigo-50/95 to-indigo-50/40 px-4 py-5 text-center sm:px-8">
              <div className="max-w-lg">
                <LockKeyhole className="mx-auto text-indigo-700" size={22} aria-hidden="true" />
                <p className="mt-1 text-xs font-semibold text-indigo-800">{t.remaining(locked)}</p>
                <p className="mt-2 font-bold text-slate-900 sm:text-lg">{t.locked}</p>
                <SubscriptionDialog lang={lang} signedIn={!!user} demo={demo} />
              </div>
            </div>
          </div>
        )}
      </section>

      {subscription && (
        <section className="mt-8 rounded-2xl border border-indigo-100 bg-indigo-50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">{t.variants}</h2>
            <Link
              href={`/account?lang=${lang}`}
              className="text-sm font-semibold text-indigo-700 hover:underline"
            >
              {lang === "kk" ? "Жеке кабинет" : "Аккаунт"}
            </Link>
          </div>
          <ul className="mt-4 grid gap-2">
            {variants.map((variant) => (
              <li key={variant.id}>
                <Link
                  href={`/test/${encodeURIComponent(variant.id)}?${testQuery}`}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:underline"
                >
                  <BookOpen size={17} aria-hidden="true" />
                  {lang === "kk"
                    ? variant.titleKk || variant.titleRu
                    : variant.titleRu || variant.titleKk}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

export default function ResultsPage(props: Props) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto mt-16 h-48 max-w-xl animate-pulse rounded-2xl bg-indigo-50" />
      }
    >
      <ResultContent {...props} />
    </Suspense>
  );
}

export const instant = false;
