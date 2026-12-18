"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import PlatformShell from "@/components/platform-shell";
import SubscriptionPaywall from "@/components/subscription-paywall";
import { localizeTopic, type Language } from "@/lib/i18n";
import {
  toPracticeQuestion,
  type PracticeMistake,
  type PracticeQuestion,
  type PracticeSubject,
  type RawQuestion,
} from "@/lib/practice";

type Tab = "topics" | "mistakes";

type Session = {
  source: Tab;
  subjectId: string;
  topic: string;
  label: string;
  questions: PracticeQuestion[];
};

type Props = {
  subjects: PracticeSubject[];
  initialMistakes: PracticeMistake[];
  initialTab: Tab;
  initialLang: Language;
  userName: string | null;
  subscription: { active: boolean };
};

const copy = {
  ru: {
    topicsTab: "Тренажёр по темам",
    mistakesTab: "Ошибки",
    loginRequired: "Войдите в аккаунт",
    loadError: "Не удалось загрузить вопросы",
    noQuestions: "По этому предмету пока нет вопросов. Выберите другой предмет.",
    checkError: "Не удалось проверить ответ",
    mistakesTopic: "Ошибки",
    mistakesSession: "Повторение ошибок",
    chooseAll: "Выберите все правильные ответы",
    check: "Проверяем…",
    checkAnswer: "Проверить ответ",
    correct: "Верно!",
    wrong: "Неверно",
    correctAnswer: "Правильный ответ:",
    finish: "Завершить",
    next: "Далее",
    finished: "Тренировка завершена",
    percentCorrect: "% верных ответов",
    remainingMistakes: "Осталось неразобранных ошибок:",
    again: "Ещё раз",
    repeatMistakes: "Повторить ошибки",
    toMistakes: "К ошибкам",
    toTopics: "К тренажёру",
    chooseSubjectTitle: "Выберите предмет",
    upToTen: "В каждой тренировке до 10 вопросов",
    comingSoon: "Скоро появится",
    questionCount: (count: string) => `${count} вопросов`,
    loadingQuestions: "Загружаем вопросы…",
    howTitle: "Как работает тренажёр",
    howSteps: [
      "1. Выберите предмет — тренажёр сразу подберёт до 10 вопросов из банка.",
      "2. Ответьте на вопросы и сразу получите проверку с правильным ответом.",
      "3. Ошибочные вопросы попадут во вкладку «Ошибки», где их можно повторить.",
    ],
    available: "Доступно для тренировки",
    questionsIn: (count: number) => `вопросов в ${count} предметах`,
    noMistakes: "Ошибок пока нет",
    noMistakesHint:
      "Решите тренировку по любой теме — вопросы, в которых вы ошиблись, появятся здесь.",
    goTopics: "Перейти к темам",
    yourMistakes: "Ваши ошибки",
    mistakesHint: "Вопросы, в которых последняя попытка была неверной",
    showAnswer: "Показать правильный ответ",
  },
  kk: {
    topicsTab: "Тақырыптар бойынша жаттығу",
    mistakesTab: "Қателер",
    loginRequired: "Аккаунтқа кіріңіз",
    loadError: "Сұрақтарды жүктеу мүмкін болмады",
    noQuestions: "Бұл пәнде әзірге сұрақ жоқ. Басқа пәнді таңдаңыз.",
    checkError: "Жауапты тексеру мүмкін болмады",
    mistakesTopic: "Қателер",
    mistakesSession: "Қателерді қайталау",
    chooseAll: "Барлық дұрыс жауапты таңдаңыз",
    check: "Тексеріліп жатыр…",
    checkAnswer: "Жауапты тексеру",
    correct: "Дұрыс!",
    wrong: "Қате",
    correctAnswer: "Дұрыс жауап:",
    finish: "Аяқтау",
    next: "Келесі",
    finished: "Жаттығу аяқталды",
    percentCorrect: "% дұрыс жауап",
    remainingMistakes: "Шешілмеген қателер қалды:",
    again: "Қайтадан",
    repeatMistakes: "Қателерді қайталау",
    toMistakes: "Қателерге",
    toTopics: "Жаттықтырғышқа",
    chooseSubjectTitle: "Пәнді таңдаңыз",
    upToTen: "Әр жаттығуда 10 сұраққа дейін",
    comingSoon: "Жақында пайда болады",
    questionCount: (count: string) => `${count} сұрақ`,
    loadingQuestions: "Сұрақтар жүктеліп жатыр…",
    howTitle: "Жаттықтырғыш қалай жұмыс істейді",
    howSteps: [
      "1. Пәнді таңдаңыз — жаттықтырғыш банктен 10 сұраққа дейін дереу таңдап береді.",
      "2. Сұрақтарға жауап беріп, дұрыс жауабы бар тексеруді бірден алыңыз.",
      "3. Қате жауап берген сұрақтар «Қателер» қойындысына түседі, онда оларды қайталауға болады.",
    ],
    available: "Жаттығуға қолжетімді",
    questionsIn: (count: number) => `${count} пәндегі сұрақ`,
    noMistakes: "Қате әзірге жоқ",
    noMistakesHint:
      "Кез келген тақырып бойынша жаттығуды орындаңыз — қате жауап берген сұрақтар осында шығады.",
    goTopics: "Тақырыптарға өту",
    yourMistakes: "Сіздің қателеріңіз",
    mistakesHint: "Соңғы талпыныста қате жауап берілген сұрақтар",
    showAnswer: "Дұрыс жауапты көрсету",
  },
};

export default function PracticeView({
  subjects,
  initialMistakes,
  initialTab,
  initialLang,
  userName,
  subscription,
}: Props) {
  const lang = initialLang;
  const t = copy[lang];
  const kk = lang === "kk";
  const [tab, setTab] = useState<Tab>(initialTab);
  const [mistakes, setMistakes] = useState<PracticeMistake[]>(initialMistakes);

  const [session, setSession] = useState<Session | null>(null);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paywall, setPaywall] = useState<{ subjectName: string | null } | null>(null);

  useEffect(() => {
    // Refresh mistakes after a server round-trip when the language changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMistakes(initialMistakes);
  }, [initialMistakes]);

  const availableSubjects = subjects.filter((subject) => subject.available);
  const comingSoonSubjects = subjects.filter((subject) => !subject.available);
  const current = session?.questions[index] ?? null;
  const subjectLabel = (subject: PracticeSubject) =>
    kk ? subject.nameKk || subject.nameRu : subject.nameRu;

  function resetSession() {
    setSession(null);
    setIndex(0);
    setSelected([]);
    setChecked(false);
    setLastCorrect(null);
    setScore(0);
    setFinished(false);
    setError(null);
  }

  function switchTab(next: Tab) {
    resetSession();
    setTab(next);
  }

  function beginSession(next: Session) {
    setSession(next);
    setIndex(0);
    setSelected([]);
    setChecked(false);
    setLastCorrect(null);
    setScore(0);
    setFinished(false);
    setError(null);
    setTab(next.source);
  }

  async function startTopics(subject: PracticeSubject) {
    const name = subjectLabel(subject);
    if (!subscription.active) {
      setPaywall({ subjectName: name });
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/training?subject=${encodeURIComponent(subject.id)}`);
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        if (data?.error === "subscription_required") {
          setPaywall({ subjectName: name });
          return;
        }
        throw new Error(data?.error === "unauthorized" ? t.loginRequired : t.loadError);
      }
      const questions = ((data?.questions ?? []) as RawQuestion[])
        .map((item) => toPracticeQuestion(item, subject.id, name, lang))
        .filter(
          (item) => item.text.length > 0 && item.options.length > 0 && item.correct.length > 0,
        );
      if (!questions.length) {
        setError(t.noQuestions);
        return;
      }
      beginSession({
        source: "topics",
        subjectId: subject.id,
        topic: questions[0]?.topic ?? "",
        label: name,
        questions,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setLoading(false);
    }
  }

  function startMistakes() {
    if (!mistakes.length) return;
    if (!subscription.active) {
      setPaywall({ subjectName: null });
      return;
    }
    beginSession({
      source: "mistakes",
      subjectId: "",
      topic: t.mistakesTopic,
      label: `${t.mistakesSession} · ${mistakes.length}`,
      questions: mistakes,
    });
  }

  function chooseOption(optionId: string) {
    if (!current || checked || submitting) return;
    if (current.type === "MULTIPLE") {
      setSelected((prev) =>
        prev.includes(optionId) ? prev.filter((id) => id !== optionId) : [...prev, optionId],
      );
    } else {
      setSelected([optionId]);
    }
  }

  async function checkAnswer() {
    if (!current || !session || !selected.length || checked || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/training", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ questionId: current.id, selected }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        if (data?.error === "subscription_required") {
          setPaywall({ subjectName: session.label });
          return;
        }
        throw new Error(data?.error === "unauthorized" ? t.loginRequired : t.checkError);
      }
      const correct = Boolean(data?.correct);
      setLastCorrect(correct);
      setChecked(true);
      if (correct) {
        setScore((value) => value + 1);
        if (session.source === "mistakes") {
          setMistakes((prev) => prev.filter((item) => item.id !== current.id));
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.checkError);
    } finally {
      setSubmitting(false);
    }
  }

  async function nextQuestion() {
    if (!session || !current) return;
    if (index + 1 >= session.questions.length) {
      setFinished(true);
      if (session.source === "topics") {
        try {
          await fetch("/api/training", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              mode: "session",
              subjectId: session.subjectId,
              topic: session.topic,
              correctCount: score,
              total: session.questions.length,
            }),
          });
        } catch {
          // The answered attempts are already saved; a failed summary write should not block the UI.
        }
      }
      return;
    }
    setIndex((value) => value + 1);
    setSelected([]);
    setChecked(false);
    setLastCorrect(null);
  }

  function restart() {
    if (!session) return;
    if (session.source === "topics") {
      const subject = subjects.find((item) => item.id === session.subjectId);
      if (subject) void startTopics(subject);
      else resetSession();
      return;
    }
    if (mistakes.length) {
      startMistakes();
    } else {
      resetSession();
      setTab("mistakes");
    }
  }

  const percent = session?.questions.length
    ? Math.round((score / session.questions.length) * 100)
    : 0;
  const locale = kk ? "kk-KZ" : "ru-KZ";

  return (
    <PlatformShell
      titleRu="Тренажёр и ошибки"
      titleKk="Жаттығу және қателер"
      subtitleRu="Короткая практика по темам и разбор ошибок"
      subtitleKk="Тақырыптар бойынша қысқа жаттығу және қателерді талдау"
      userName={userName ?? undefined}
      subscription={subscription}
      initialLang={initialLang}
    >
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => switchTab("topics")}
          className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-bold transition ${
            tab === "topics" && (!session || session.source === "topics")
              ? "border-indigo-600 bg-indigo-700 text-white"
              : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300"
          }`}
        >
          <Sparkles size={16} />
          {t.topicsTab}
        </button>
        <button
          type="button"
          onClick={() => switchTab("mistakes")}
          className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-bold transition ${
            tab === "mistakes" && (!session || session.source === "mistakes")
              ? "border-indigo-600 bg-indigo-700 text-white"
              : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300"
          }`}
        >
          <TriangleAlert size={16} />
          {t.mistakesTab}
          <span
            className={`rounded-full px-2 py-0.5 text-xs ${
              tab === "mistakes" ? "bg-white/20 text-white" : "bg-rose-50 text-rose-700"
            }`}
          >
            {mistakes.length}
          </span>
        </button>
      </div>

      {error && (
        <p className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
          {error}
        </p>
      )}

      {session && !finished && current ? (
        <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-indigo-700">{session.label}</p>
            <p className="text-xs font-bold text-slate-500">
              {index + 1} / {session.questions.length}
            </p>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{
                width: `${((index + (checked ? 1 : 0)) / session.questions.length) * 100}%`,
              }}
            />
          </div>

          <h2 className="mt-5 text-xl font-bold leading-relaxed text-slate-900 sm:text-2xl">
            {current.text}
          </h2>
          {current.type === "MULTIPLE" && (
            <p className="mt-2 text-sm font-semibold text-indigo-700">{t.chooseAll}</p>
          )}

          <div className="mt-5 grid gap-3">
            {current.options.map((option) => {
              const isSelected = selected.includes(option.id);
              const isCorrect = current.correct.includes(option.id);
              let tone = "border-slate-200 hover:border-indigo-300";
              if (!checked && isSelected) tone = "border-indigo-600 bg-indigo-50";
              if (checked && isCorrect) tone = "border-emerald-500 bg-emerald-50";
              if (checked && isSelected && !isCorrect) tone = "border-rose-500 bg-rose-50";
              if (checked && !isSelected && !isCorrect) tone = "border-slate-200 opacity-70";
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={checked || submitting}
                  onClick={() => chooseOption(option.id)}
                  className={`flex min-h-12 w-full items-center gap-3 rounded-xl border p-3 text-left font-medium text-slate-900 transition ${tone}`}
                >
                  <span
                    className={`grid size-7 shrink-0 place-items-center rounded-full border text-xs font-bold uppercase ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-300 bg-white text-slate-500"
                    }`}
                  >
                    {option.id}
                  </span>
                  <span className="flex-1">{option.text}</span>
                  {checked && isCorrect && (
                    <CheckCircle2 size={20} className="shrink-0 text-emerald-600" />
                  )}
                  {checked && isSelected && !isCorrect && (
                    <XCircle size={20} className="shrink-0 text-rose-600" />
                  )}
                </button>
              );
            })}
          </div>

          {!checked ? (
            <button
              type="button"
              onClick={() => void checkAnswer()}
              disabled={!selected.length || submitting}
              className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl bg-indigo-700 px-5 font-bold text-white transition hover:bg-indigo-800 disabled:opacity-40"
            >
              {submitting ? t.check : t.checkAnswer}
              <ArrowRight size={18} />
            </button>
          ) : (
            <div
              className={`mt-5 rounded-2xl p-4 ${
                lastCorrect ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-900"
              }`}
            >
              <p className="flex items-center gap-2 font-bold">
                {lastCorrect ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
                {lastCorrect ? t.correct : t.wrong}
              </p>
              <p className="mt-2 text-sm font-semibold">
                {t.correctAnswer}{" "}
                {current.options
                  .filter((option) => current.correct.includes(option.id))
                  .map((option) => option.text)
                  .join(", ")}
              </p>
              {current.explanation && <p className="mt-2 text-sm">{current.explanation}</p>}
              <button
                type="button"
                onClick={() => void nextQuestion()}
                className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-700 px-5 font-bold text-white transition hover:bg-indigo-800"
              >
                {index + 1 >= session.questions.length ? t.finish : t.next}
                <ArrowRight size={18} />
              </button>
            </div>
          )}
        </section>
      ) : finished && session ? (
        <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 text-center sm:p-8">
          <div
            className={`mx-auto grid size-14 place-items-center rounded-full ${
              percent >= 60 ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
            }`}
          >
            <CheckCircle2 size={30} />
          </div>
          <h2 className="mt-4 text-2xl font-black text-slate-900">{t.finished}</h2>
          <p className="mt-2 text-slate-500">{session.label}</p>
          <p className="mt-5 text-4xl font-black text-indigo-700">
            {score} / {session.questions.length}
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-500">
            {percent}
            {t.percentCorrect}
          </p>
          {session.source === "mistakes" && (
            <p className="mt-4 text-sm text-slate-600">
              {t.remainingMistakes} <b>{mistakes.length}</b>
            </p>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {(session.source === "topics" || mistakes.length > 0) && (
              <button
                type="button"
                onClick={restart}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-indigo-700 px-5 font-bold text-white transition hover:bg-indigo-800"
              >
                <RotateCcw size={18} />
                {session.source === "topics" ? t.again : t.repeatMistakes}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const next: Tab = session.source === "topics" ? "mistakes" : "topics";
                switchTab(next);
              }}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 font-bold text-slate-700 transition hover:border-indigo-300"
            >
              {session.source === "topics" ? t.toMistakes : t.toTopics}
            </button>
          </div>
        </section>
      ) : tab === "topics" ? (
        <section className="mt-5 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7">
            <h2 className="text-lg font-extrabold text-slate-900">{t.chooseSubjectTitle}</h2>
            <p className="mt-1 text-sm text-slate-500">{t.upToTen}</p>

            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {availableSubjects.map((subject) => (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => void startTopics(subject)}
                  disabled={loading}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left transition hover:border-indigo-400 hover:bg-indigo-50/60 disabled:opacity-50"
                >
                  <span>
                    <span className="block text-sm font-bold text-slate-900">
                      {subjectLabel(subject)}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {t.questionCount(subject.count.toLocaleString(locale))}
                    </span>
                  </span>
                  <ArrowRight size={18} className="shrink-0 text-indigo-600" />
                </button>
              ))}
            </div>

            {loading && (
              <p className="mt-4 text-sm font-semibold text-indigo-700">{t.loadingQuestions}</p>
            )}

            {comingSoonSubjects.length > 0 && (
              <div className="mt-6 border-t border-slate-100 pt-5">
                <div className="grid gap-2 sm:grid-cols-2">
                  {comingSoonSubjects.map((subject) => (
                    <div
                      key={subject.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3"
                    >
                      <span className="text-sm font-semibold text-slate-400">
                        {subjectLabel(subject)}
                      </span>
                      <span className="shrink-0 rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-500">
                        {t.comingSoon}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-indigo-100 bg-indigo-50/70 p-5 sm:p-7">
            <div className="flex items-center gap-2 text-indigo-800">
              <Sparkles size={20} />
              <h2 className="font-extrabold">{t.howTitle}</h2>
            </div>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700">
              {t.howSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
            <div className="mt-5 rounded-2xl bg-white/80 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-indigo-500">
                {t.available}
              </p>
              <p className="mt-1 text-2xl font-black text-slate-900">
                {availableSubjects
                  .reduce((sum, subject) => sum + subject.count, 0)
                  .toLocaleString(locale)}
              </p>
              <p className="text-sm text-slate-500">{t.questionsIn(availableSubjects.length)}</p>
            </div>
          </div>
        </section>
      ) : (
        <section className="mt-5">
          {mistakes.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center sm:p-10">
              <div className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 size={30} />
              </div>
              <h2 className="mt-4 text-xl font-extrabold text-slate-900">{t.noMistakes}</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">{t.noMistakesHint}</p>
              <button
                type="button"
                onClick={() => switchTab("topics")}
                className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl bg-indigo-700 px-5 font-bold text-white transition hover:bg-indigo-800"
              >
                {t.goTopics}
                <ArrowRight size={18} />
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">{t.yourMistakes}</h2>
                  <p className="text-sm text-slate-500">{t.mistakesHint}</p>
                </div>
                <button
                  type="button"
                  onClick={startMistakes}
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-indigo-700 px-5 font-bold text-white transition hover:bg-indigo-800"
                >
                  <RotateCcw size={18} />
                  {t.repeatMistakes} ({mistakes.length})
                </button>
              </div>
              <div className="mt-4 grid gap-3">
                {mistakes.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-indigo-700">
                        {item.subjectName} · {localizeTopic(item.topic, lang)}
                      </p>
                      <time className="text-xs text-slate-400" dateTime={item.wrongAt}>
                        {new Date(item.wrongAt).toLocaleDateString(locale)}
                      </time>
                    </div>
                    <p className="mt-2 font-semibold leading-relaxed text-slate-900">{item.text}</p>
                    <details className="mt-3">
                      <summary className="cursor-pointer text-sm font-bold text-indigo-700 hover:underline">
                        {t.showAnswer}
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
              </div>
            </>
          )}
        </section>
      )}
      <SubscriptionPaywall
        open={paywall !== null}
        lang={lang}
        subjectName={paywall?.subjectName ?? null}
        onClose={() => setPaywall(null)}
      />
    </PlatformShell>
  );
}
