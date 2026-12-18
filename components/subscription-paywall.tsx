"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Check, LockKeyhole, X } from "lucide-react";
import type { Language } from "@/lib/i18n";

const copy = {
  ru: {
    close: "Закрыть",
    badge: "Доступ по подписке",
    title: "Тренировка доступна по подписке",
    text: (subject: string | null) =>
      subject
        ? `Предмет «${subject}» и остальные тренировки открываются после оформления подписки.`
        : "Тренировки и повторение ошибок открываются после оформления подписки.",
    features: [
      "Все предметы и вопросы в тренажёре",
      "ИИ-разбор ошибок",
      "История результатов и аналитика",
    ],
    buy: "Оформить подписку",
    later: "Позже",
  },
  kk: {
    close: "Жабу",
    badge: "Жазылым бойынша қолжетімді",
    title: "Жаттығу жазылым бойынша қолжетімді",
    text: (subject: string | null) =>
      subject
        ? `«${subject}» пәні және қалған жаттығулар жазылымды рәсімдегеннен кейін ашылады.`
        : "Жаттығулар мен қателерді қайталау жазылымды рәсімдегеннен кейін ашылады.",
    features: [
      "Жаттықтырғыштағы барлық пәндер мен сұрақтар",
      "Қателерді ЖИ талдауы",
      "Нәтижелер тарихы мен талдау",
    ],
    buy: "Жазылымды рәсімдеу",
    later: "Кейін",
  },
};

export default function SubscriptionPaywall({
  open,
  lang,
  subjectName,
  onClose,
}: {
  open: boolean;
  lang: Language;
  subjectName: string | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  const t = copy[lang];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscription-paywall-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 sm:items-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-indigo-100 bg-white p-6 shadow-2xl sm:p-7"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
            <LockKeyhole size={24} aria-hidden="true" />
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="grid size-9 cursor-pointer place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <p className="mt-4 text-[11px] font-extrabold tracking-[0.14em] text-indigo-600 uppercase">
          {t.badge}
        </p>
        <h2
          id="subscription-paywall-title"
          className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950"
        >
          {t.title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">{t.text(subjectName)}</p>
        <ul className="mt-4 grid gap-2 text-sm text-slate-700">
          {t.features.map((feature) => (
            <li key={feature} className="flex gap-2">
              <Check size={17} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
              {feature}
            </li>
          ))}
        </ul>
        <Link
          href={`/checkout?plan=base&lang=${lang}`}
          className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
        >
          {t.buy}
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={onClose}
          className="mt-3 inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-700"
        >
          {t.later}
        </button>
      </div>
    </div>
  );
}
