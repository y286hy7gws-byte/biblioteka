"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowRight, LockKeyhole, Sparkles, X } from "lucide-react";
import { formatPrice, plans, type PlanId } from "@/lib/plans";
import type { Language } from "@/lib/test";

export default function SubscriptionDialog({
  lang,
  signedIn,
  demo = false,
}: {
  lang: Language;
  signedIn: boolean;
  demo?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const kk = lang === "kk";

  const href = (plan: PlanId) => {
    const target = `/checkout?plan=${plan}&lang=${lang}`;
    return signedIn || demo ? target : `/account?returnTo=${encodeURIComponent(target)}`;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700"
      >
        {kk ? "Жазылым туралы" : "Подробнее о подписке"}
        <ArrowRight size={17} aria-hidden="true" />
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="subscription-heading"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/55"
      >
        <form method="dialog">
          <button
            type="submit"
            aria-label={kk ? "Жабу" : "Закрыть"}
            className="absolute top-4 right-4 grid size-11 cursor-pointer place-items-center rounded-lg hover:bg-slate-100"
          >
            <X size={21} />
          </button>
        </form>
        <span className="grid size-11 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
          <LockKeyhole size={23} aria-hidden="true" />
        </span>
        <h2 id="subscription-heading" className="mt-4 text-2xl font-bold">
          {kk ? "Qadam жазылымы" : "Подписка Qadam"}
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {kk
            ? "Барлық қатенің толық талдауы, барлық нұсқалар және дайындық беті төлемнен кейін бірден ашылады."
            : "Полный разбор всех ошибок, все варианты ЕНТ и страница подготовки открываются сразу после оплаты."}
        </p>

        <div className="mt-4 grid gap-2">
          {(["base", "sprint"] as const).map((id) => {
            const plan = plans[id];
            return (
              <Link
                key={id}
                href={href(id)}
                className="group rounded-2xl border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/50"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-bold text-slate-900">{kk ? plan.nameKk : plan.nameRu}</span>
                  <span className="shrink-0 font-extrabold text-indigo-700">
                    {formatPrice(plan.price)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    {kk ? plan.durationKk : plan.durationRu}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 group-hover:underline">
                    {kk ? "Рәсімдеу" : "Оформить"}
                    <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        {!signedIn && !demo && (
          <p className="mt-3 flex items-start gap-1.5 text-xs leading-5 text-slate-500">
            <Sparkles size={14} className="mt-0.5 shrink-0 text-indigo-500" aria-hidden="true" />
            {kk
              ? "Алдымен жеке кабинетке кіріңіз — біз сізді төлемге қайтарамыз."
              : "Сначала войдите в аккаунт — мы вернём вас к оплате."}
          </p>
        )}
      </dialog>
    </>
  );
}
