"use client";

import { useState } from "react";
import SubscriptionPaywall from "@/components/subscription-paywall";
import { localizeTopic, type Language } from "@/lib/i18n";

type Subject = {
  id: string;
  nameRu: string;
  nameKk: string;
  available: boolean;
  count: number;
};
type Option = { id: string; text: string };
type Question = {
  id: string;
  topic: string;
  textRu: string;
  textKk: string;
  optionsRu: unknown;
  optionsKk: unknown;
  correctOptionIds: unknown;
  explanationRu: string | null;
  explanationKk: string | null;
};

function parseOptions(value: unknown): Option[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (
      typeof item === "object" &&
      item !== null &&
      typeof (item as { id?: unknown }).id === "string" &&
      typeof (item as { text?: unknown }).text === "string"
    ) {
      return [{ id: (item as { id: string }).id, text: (item as { text: string }).text }];
    }
    return [];
  });
}

export default function Training({
  lang,
  subjects,
  subscriptionActive,
}: {
  lang: Language;
  subjects: Subject[];
  subscriptionActive: boolean;
}) {
  const kk = lang === "kk";
  const [questions, setQuestions] = useState<Question[]>([]),
    [index, setIndex] = useState(0),
    [choice, setChoice] = useState<string[]>([]),
    [done, setDone] = useState(false),
    [busy, setBusy] = useState(false),
    [score, setScore] = useState(0),
    [sessionSubjectId, setSessionSubjectId] = useState(""),
    [error, setError] = useState<string | null>(null),
    [paywallSubject, setPaywallSubject] = useState<string | null>(null);
  const q = questions[index];
  const rawRu = parseOptions(q?.optionsRu);
  const rawKk = parseOptions(q?.optionsKk);
  const options = kk ? (rawKk.length ? rawKk : rawRu) : rawRu.length ? rawRu : rawKk;
  const correct = (q?.correctOptionIds as string[] | undefined) ?? [];
  const subjectName = (s: Subject) => (kk ? s.nameKk || s.nameRu : s.nameRu);
  const available = subjects.filter((s) => s.available);
  const comingSoon = subjects.filter((s) => !s.available);
  const locale = kk ? "kk-KZ" : "ru-KZ";

  async function start(s: Subject) {
    if (!s.available) return;
    if (!subscriptionActive) {
      setPaywallSubject(subjectName(s));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(`/api/training?subject=${encodeURIComponent(s.id)}`);
      const data = await r.json().catch(() => null);
      if (!r.ok) {
        if (data?.error === "subscription_required") {
          setPaywallSubject(subjectName(s));
          return;
        }
        throw new Error(
          data?.error === "unauthorized"
            ? kk
              ? "Аккаунтқа кіріңіз"
              : "Войдите в аккаунт"
            : kk
              ? "Сұрақтарды жүктеу мүмкін болмады"
              : "Не удалось загрузить вопросы",
        );
      }
      const list = Array.isArray(data?.questions) ? (data.questions as Question[]) : [];
      if (!list.length) {
        setError(kk ? "Бұл пәнде әзірге сұрақ жоқ." : "По этому предмету пока нет вопросов.");
        return;
      }
      setSessionSubjectId(s.id);
      setQuestions(list);
      setIndex(0);
      setChoice([]);
      setDone(false);
      setScore(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : kk ? "Қате орын алды" : "Произошла ошибка");
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    if (!q) return;
    const response = await fetch("/api/training", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ questionId: q.id, selected: choice }),
    });
    const result = await response.json().catch(() => null);
    const nextScore = score + (result?.correct ? 1 : 0);
    setScore(nextScore);
    if (index + 1 >= questions.length) {
      await fetch("/api/training", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode: "session",
          subjectId: sessionSubjectId,
          topic: questions[0]?.topic ?? "",
          correctCount: nextScore,
          total: questions.length,
        }),
      }).catch(() => null);
      setDone(true);
    } else {
      setIndex(index + 1);
      setChoice([]);
    }
  }

  function reset() {
    setQuestions([]);
    setIndex(0);
    setChoice([]);
    setDone(false);
    setScore(0);
    setError(null);
  }

  return (
    <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 sm:p-7">
      {!q || done ? (
        <>
          {done ? (
            <div className="mb-5 rounded-xl bg-emerald-50 p-4">
              <p className="font-bold text-emerald-800">
                {kk ? "Жаттығу аяқталды" : "Тренировка завершена"}: {score}/{questions.length}
              </p>
              <button
                type="button"
                onClick={reset}
                className="mt-2 text-sm font-bold text-emerald-900 underline"
              >
                {kk ? "Басқа пәнді таңдау" : "Выбрать другой предмет"}
              </button>
            </div>
          ) : null}

          {error ? (
            <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              {error}
            </p>
          ) : null}

          <h2 className="text-lg font-extrabold text-slate-900">
            {kk ? "Пәнді таңдаңыз" : "Выберите предмет"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {kk ? "Әр жаттығуда 10 сұраққа дейін" : "В каждой тренировке до 10 вопросов"}
          </p>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {available.map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={busy}
                onClick={() => void start(s)}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left transition hover:border-indigo-400 hover:bg-indigo-50/60 disabled:opacity-50"
              >
                <span>
                  <span className="block text-sm font-bold text-slate-900">{subjectName(s)}</span>
                  <span className="block text-xs text-slate-500">
                    {s.count.toLocaleString(locale)} {kk ? "сұрақ" : "вопросов"}
                  </span>
                </span>
                <span className="text-indigo-600">→</span>
              </button>
            ))}
          </div>

          {busy ? (
            <p className="mt-4 text-sm font-semibold text-indigo-700">
              {kk ? "Сұрақтар жүктеліп жатыр…" : "Загружаем вопросы…"}
            </p>
          ) : null}

          {comingSoon.length > 0 ? (
            <div className="mt-6 border-t border-slate-100 pt-5">
              <div className="grid gap-2 sm:grid-cols-2">
                {comingSoon.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3"
                  >
                    <span className="text-sm font-semibold text-slate-400">{subjectName(s)}</span>
                    <span className="shrink-0 rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-500">
                      {kk ? "Жақында пайда болады" : "Скоро появится"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <>
          <p className="text-sm font-semibold text-indigo-700">
            {index + 1} / {questions.length} · {localizeTopic(q.topic, lang)}
          </p>
          <h2 className="mt-4 text-xl font-bold">
            {kk ? q.textKk || q.textRu : q.textRu || q.textKk}
          </h2>
          <div className="mt-5 grid gap-3">
            {options.map((o) => (
              <button
                key={o.id}
                disabled={choice.length > 0}
                onClick={() => setChoice([o.id])}
                className={`min-h-12 rounded-xl border p-3 text-left ${choice.includes(o.id) ? "border-indigo-600 bg-indigo-50" : "border-slate-200"}`}
              >
                {o.text}
              </button>
            ))}
          </div>
          {choice.length > 0 && (
            <div
              className={`mt-5 rounded-xl p-4 ${choice[0] === correct[0] ? "bg-emerald-50" : "bg-rose-50"}`}
            >
              <b>
                {kk ? "Дұрыс жауап" : "Правильный ответ"}:{" "}
                {options
                  .filter((o) => correct.includes(o.id))
                  .map((o) => o.text)
                  .join(", ")}
              </b>
              <p className="mt-2 text-sm">
                {(kk ? q.explanationKk || q.explanationRu : q.explanationRu || q.explanationKk) ||
                  (kk ? "Түсіндірме әзірге жоқ" : "Объяснение пока не добавлено")}
              </p>
              <button
                onClick={submit}
                className="mt-4 rounded-lg bg-indigo-700 px-4 py-2 font-bold text-white"
              >
                {kk ? "Келесі" : "Далее"}
              </button>
            </div>
          )}
        </>
      )}
      <SubscriptionPaywall
        open={paywallSubject !== null}
        lang={lang}
        subjectName={paywallSubject}
        onClose={() => setPaywallSubject(null)}
      />
    </div>
  );
}
