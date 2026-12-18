"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { isRecord, type Language } from "@/lib/test";

export default function ExplainButton({
  attemptId,
  questionId,
  lang,
}: {
  attemptId: string;
  questionId: string;
  lang: Language;
}) {
  const [review, setReview] = useState<{ explanation: string; feedback: string }>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const kk = lang === "kk";

  async function requestExplanation() {
    setPending(true);
    setError(false);
    try {
      const response = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId, questionId }),
        signal: AbortSignal.timeout(25_000),
      });
      if (!response.ok) throw new Error("Explanation unavailable");
      const data: unknown = await response.json();
      if (
        !isRecord(data) ||
        typeof data.explanation !== "string" ||
        typeof data.feedback !== "string"
      ) {
        throw new Error("Invalid explanation");
      }
      setReview({ explanation: data.explanation, feedback: data.feedback });
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  if (review)
    return (
      <div aria-live="polite" className="mt-3 rounded-xl bg-indigo-50 p-3 text-sm leading-6">
        <p className="font-semibold">{review.feedback}</p>
        <p className="mt-2 whitespace-pre-wrap">{review.explanation}</p>
      </div>
    );
  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={requestExplanation}
        className="mt-3 inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-indigo-700 enabled:hover:underline disabled:opacity-60"
      >
        <Sparkles aria-hidden="true" size={16} />
        {pending
          ? kk
            ? "Талдау дайындалуда…"
            : "Готовим разбор…"
          : kk
            ? "ЖИ арқылы қадамдап талдау"
            : "Получить пошаговый ИИ-разбор"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-rose-700">
          {kk
            ? "Талдау қолжетімсіз. Кейінірек қайталап көріңіз."
            : "Разбор недоступен. Попробуйте ещё раз позже."}
        </p>
      )}
    </>
  );
}
