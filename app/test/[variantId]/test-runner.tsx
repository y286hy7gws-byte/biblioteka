"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Clock3, Flag, GraduationCap } from "lucide-react";
import {
  isRecord,
  normalizeAnswers,
  type Answers,
  type Selection,
  type TestSubject,
} from "@/lib/test";

const legacyDurationMs = 240 * 60 * 1000;
const guestKey = "qadam:guest";
const words = {
  ru: {
    back: "На главную",
    finish: "Завершить тест",
    sending: "Сохраняем…",
    timer: "Время прохождения",
    answered: "Отвечено",
    previous: "Назад",
    next: "Далее",
    subject: "Предметы",
    navigator: "Вопросы",
    question: "Вопрос",
    single: "Выберите один ответ",
    multiple: "Выберите все правильные ответы",
    error:
      "Результат не сохранился. Ответы доступны на этой странице, попробуйте завершить тест ещё раз.",
    savingUnavailable:
      "Браузер заблокировал сохранение. Ответы сохранятся до закрытия или обновления страницы.",
    context: "Контекст задания",
    image: "Иллюстрация к заданию",
  },
  kk: {
    back: "Басты бетке",
    finish: "Тестті аяқтау",
    sending: "Сақталып жатыр…",
    timer: "Өту уақыты",
    answered: "Жауап берілді",
    previous: "Артқа",
    next: "Келесі",
    subject: "Пәндер",
    navigator: "Сұрақтар",
    question: "Сұрақ",
    single: "Бір жауапты таңдаңыз",
    multiple: "Барлық дұрыс жауапты таңдаңыз",
    error: "Нәтиже сақталмады. Жауаптар осы бетте бар, тестті қайта аяқтап көріңіз.",
    savingUnavailable:
      "Браузер сақтауға рұқсат бермеді. Бетті жапқанға немесе жаңартқанға дейін жауаптар сақталады.",
    context: "Тапсырма мәтіні",
    image: "Тапсырмаға арналған сурет",
  },
};

type Draft = { startedAt: number; attemptId: string; answers: Answers; index: number };
type Props = { id: string; title: string; selection: Selection; subjects: TestSubject[] };

function randomId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function formatTime(seconds: number) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}

export default function TestRunner({ id, title, selection, subjects }: Props) {
  const t = words[selection.lang];
  const storageKey = `qadam:test:${id}:${selection.lang}:${selection.p1}:${selection.p2}`;
  const questions = subjects.flatMap((subject) => subject.questions);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [storageFailed, setStorageFailed] = useState(false);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const guest = useRef("");
  const submitting = useRef(false);
  const startedAt = draft?.startedAt;

  useEffect(() => {
    document.documentElement.lang = selection.lang;
    document.title = `${title} · Qadam`;
  }, [selection.lang, title]);

  useEffect(() => {
    const task = window.setTimeout(() => {
      let saved: unknown;
      let storageOk = true;
      try {
        guest.current = localStorage.getItem(guestKey) ?? "";
        saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      } catch (error) {
        storageOk = error instanceof SyntaxError;
      }

      if (!/^[a-f0-9]{32}$/.test(guest.current)) guest.current = randomId();
      const allQuestions = subjects.flatMap((subject) => subject.questions);
      const fresh: Draft = {
        startedAt: Date.now(),
        attemptId: randomId(),
        answers: {},
        index: 0,
      };

      const savedStartedAt =
        isRecord(saved) && typeof saved.startedAt === "number" && Number.isFinite(saved.startedAt)
          ? saved.startedAt
          : isRecord(saved) && typeof saved.deadline === "number" && Number.isFinite(saved.deadline)
            ? saved.deadline - legacyDurationMs
            : null;

      if (
        savedStartedAt !== null &&
        isRecord(saved) &&
        typeof saved.attemptId === "string" &&
        /^[a-f0-9]{32}$/.test(saved.attemptId)
      ) {
        fresh.startedAt = savedStartedAt;
        fresh.attemptId = saved.attemptId;
        fresh.answers = normalizeAnswers(saved.answers, allQuestions) ?? {};
        if (
          typeof saved.index === "number" &&
          Number.isInteger(saved.index) &&
          saved.index >= 0 &&
          saved.index < allQuestions.length
        ) {
          fresh.index = saved.index;
        }
      }

      if (storageOk) {
        try {
          localStorage.setItem(guestKey, guest.current);
          localStorage.setItem(storageKey, JSON.stringify(fresh));
        } catch {
          storageOk = false;
        }
      }
      setStorageFailed(!storageOk);
      setSeconds(Math.max(0, Math.floor((Date.now() - fresh.startedAt) / 1000)));
      setDraft(fresh);
    }, 0);
    return () => window.clearTimeout(task);
  }, [storageKey, subjects]);

  useEffect(() => {
    if (startedAt === undefined) return;
    const tick = () => setSeconds(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [startedAt]);

  function save(next: Draft) {
    setDraft(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setStorageFailed(false);
    } catch {
      setStorageFailed(true);
    }
  }

  async function submit() {
    if (!draft || submitting.current) return;
    submitting.current = true;
    setSending(true);
    setFailed(false);
    try {
      const response = await fetch("/api/test/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({
          lang: selection.lang,
          p1SubjectCode: selection.p1,
          p2SubjectCode: selection.p2,
          variantId: id,
          attemptId: draft.attemptId,
          guestId: guest.current,
          answers: draft.answers,
        }),
      });
      if (!response.ok) throw new Error("Submission failed");
      const result: unknown = await response.json();
      if (!isRecord(result) || result.attemptId !== draft.attemptId)
        throw new Error("Invalid response");
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // The attempt is already saved on the server.
      }
      window.location.replace(`/results/${draft.attemptId}`);
    } catch {
      setFailed(true);
      setSending(false);
      submitting.current = false;
    }
  }

  if (!draft)
    return <div className="mx-auto mt-16 h-48 max-w-3xl animate-pulse rounded-2xl bg-indigo-50" />;

  const index = draft.index;
  const question = questions[index];
  const activeSubject = subjects.find((subject) =>
    subject.questions.some(({ id }) => id === question.id),
  );
  const selected = draft.answers[question.id] ?? [];
  const answered = Object.keys(draft.answers).length;

  function choose(optionId: string) {
    if (!draft || submitting.current) return;
    const next =
      question.type === "SINGLE"
        ? [optionId]
        : selected.includes(optionId)
          ? selected.filter((value) => value !== optionId)
          : [...selected, optionId];
    const answers = { ...draft.answers };
    if (next.length) answers[question.id] = next;
    else delete answers[question.id];
    save({ ...draft, answers });
  }

  return (
    <div lang={selection.lang}>
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-8">
          <Link
            href={`/?lang=${selection.lang}`}
            aria-label={t.back}
            className="inline-flex items-center gap-2 font-bold text-slate-800"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-indigo-600 text-white">
              <GraduationCap size={19} />
            </span>
            <span className="hidden sm:inline">Qadam.</span>
          </Link>
          <div
            role="timer"
            aria-label={t.timer}
            className="flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-2 font-mono text-sm font-bold text-indigo-700 tabular-nums sm:text-base"
          >
            <Clock3 size={16} aria-hidden="true" />
            {formatTime(seconds)}
          </div>
          <button
            type="button"
            onClick={submit}
            disabled={sending}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-70 sm:text-sm"
          >
            <Flag size={15} aria-hidden="true" />
            {sending ? t.sending : t.finish}
          </button>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-4 py-7 sm:px-8 sm:py-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          <p className="text-sm font-semibold text-emerald-700">
            {t.answered} {answered} / {questions.length}
          </p>
        </div>
        <progress
          max={questions.length}
          value={answered}
          aria-label={t.answered}
          className="mt-3 block h-1.5 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-slate-200 [&::-webkit-progress-value]:bg-emerald-600 [&::-moz-progress-bar]:bg-emerald-600"
        />

        {failed && (
          <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
            {t.error}
          </p>
        )}
        {storageFailed && (
          <p role="status" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            {t.savingUnavailable}
          </p>
        )}

        <nav aria-label={t.subject} className="mt-5 flex gap-2 overflow-x-auto p-1 pb-3">
          {subjects.map((subject) => (
            <button
              key={subject.code}
              type="button"
              aria-pressed={activeSubject?.code === subject.code}
              onClick={() => save({ ...draft, index: questions.indexOf(subject.questions[0]) })}
              className={`min-h-11 shrink-0 cursor-pointer rounded-xl px-3.5 py-2.5 text-sm font-semibold ${activeSubject?.code === subject.code ? "bg-indigo-600 text-white" : "border border-slate-200 bg-white text-slate-700 hover:border-indigo-300"}`}
            >
              {subject.name}
            </button>
          ))}
        </nav>

        <div className="mt-2 grid gap-4 lg:grid-cols-[1fr_17rem] lg:items-start">
          <aside className="rounded-2xl border border-slate-200 bg-white p-4 lg:order-2 lg:p-5">
            <h2 className="text-sm font-bold">{t.navigator}</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {questions.map(({ id }, number) => {
                const done = Boolean(draft.answers[id]);
                return (
                  <button
                    type="button"
                    key={id}
                    aria-current={index === number ? "step" : undefined}
                    aria-label={`${t.question} ${number + 1}${done ? `, ${t.answered.toLowerCase()}` : ""}`}
                    onClick={() => save({ ...draft, index: number })}
                    className={`relative grid size-11 cursor-pointer place-items-center rounded-lg border text-xs font-bold ${index === number ? "border-indigo-600 bg-indigo-600 text-white" : done ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300"}`}
                  >
                    {number + 1}
                    {done && index === number && (
                      <span className="absolute top-1 right-1 size-1.5 rounded-full bg-emerald-300" />
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          <section
            aria-labelledby="question-title"
            className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-7"
          >
            <p className="text-sm font-bold text-indigo-700">
              {t.question} {index + 1} / {questions.length}
            </p>
            {question.context && (
              <div className="mt-4 rounded-xl bg-indigo-50 p-4 text-sm leading-6 text-slate-800">
                <p className="font-bold">{t.context}</p>
                {question.context.text && (
                  <p className="mt-1 whitespace-pre-wrap">{question.context.text}</p>
                )}
                {/* eslint-disable-next-line @next/next/no-img-element -- question images can come from arbitrary approved storage hosts */}
                {question.context.imageUrl && (
                  <img
                    src={question.context.imageUrl}
                    alt={t.image}
                    className="mt-2 max-h-80 max-w-full rounded-lg object-contain"
                  />
                )}
              </div>
            )}
            <fieldset className="mt-3 min-w-0" disabled={sending}>
              <legend
                id="question-title"
                className="text-xl leading-snug font-bold wrap-break-word sm:text-2xl"
              >
                {question.text}
              </legend>
              <p className="mt-2 text-sm text-slate-600">
                {question.type === "SINGLE" ? t.single : t.multiple}
              </p>
              <div className="mt-4 grid gap-2">
                {question.options.map((option) => {
                  const checked = selected.includes(option.id);
                  return (
                    <label
                      key={option.id}
                      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-6 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-600 has-[:enabled]:cursor-pointer ${checked ? "border-indigo-400 bg-indigo-50 text-indigo-950" : "border-slate-200 bg-white hover:border-indigo-200"}`}
                    >
                      <input
                        className="sr-only"
                        type={question.type === "SINGLE" ? "radio" : "checkbox"}
                        name={question.id}
                        value={option.id}
                        checked={checked}
                        onChange={() => choose(option.id)}
                      />
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 grid size-5 shrink-0 place-items-center border ${question.type === "SINGLE" ? "rounded-full" : "rounded-md"} ${checked ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-400"}`}
                      >
                        {checked &&
                          (question.type === "SINGLE" ? (
                            <span className="size-2 rounded-full bg-white" />
                          ) : (
                            <Check size={13} />
                          ))}
                      </span>
                      <span className="min-w-0 wrap-break-word">{option.text}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="mt-6 flex justify-between gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => save({ ...draft, index: index - 1 })}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 enabled:hover:bg-slate-100 disabled:opacity-40"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                {t.previous}
              </button>
              {index < questions.length - 1 && (
                <button
                  type="button"
                  onClick={() => save({ ...draft, index: index + 1 })}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  {t.next}
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
