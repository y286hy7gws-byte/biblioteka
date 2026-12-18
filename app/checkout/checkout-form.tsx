"use client";

import { useActionState, useState } from "react";
import {
  Check,
  CreditCard,
  LoaderCircle,
  LockKeyhole,
  QrCode,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { formatPrice, plans, type PlanId } from "@/lib/plans";
import { payForPlan, startDemoSubscription, type CheckoutError } from "./actions";

const methods = [
  { id: "kaspi", ru: "Kaspi QR", kk: "Kaspi QR", icon: QrCode },
  { id: "freedom", ru: "Freedom Pay", kk: "Freedom Pay", icon: Wallet },
  { id: "card", ru: "Банковская карта", kk: "Банк картасы", icon: CreditCard },
] as const;

const errors: Record<Exclude<CheckoutError, null>, { ru: string; kk: string }> = {
  unauthorized: {
    ru: "Сессия истекла. Войдите в аккаунт и попробуйте снова.",
    kk: "Сессия аяқталды. Аккаунтқа кіріп, қайталап көріңіз.",
  },
  invalid: {
    ru: "Проверьте тариф, способ оплаты и согласие с условиями.",
    kk: "Тарифті, төлем әдісін және шарттармен келісуді тексеріңіз.",
  },
  failed: {
    ru: "Не удалось активировать подписку. Попробуйте ещё раз.",
    kk: "Жазылымды іске қосу мүмкін болмады. Қайталап көріңіз.",
  },
};

export default function CheckoutForm({
  planId,
  lang,
  email,
  mode = "live",
  referralCode = "",
}: {
  planId: PlanId;
  lang: "ru" | "kk";
  email?: string;
  mode?: "live" | "demo";
  referralCode?: string;
}) {
  const plan = plans[planId];
  const kk = lang === "kk";
  const [method, setMethod] = useState<(typeof methods)[number]["id"]>("kaspi");
  const [error, action, pending] = useActionState(payForPlan, null);

  return (
    <form action={action} className="mt-5">
      <input type="hidden" name="plan" value={planId} />
      <input type="hidden" name="method" value={method} />
      <input type="hidden" name="lang" value={lang} />
      <label className="mt-4 block text-sm font-semibold text-slate-700">
        {kk ? "Реферал коды" : "Реферальный код"}
        <input
          name="referralCode"
          defaultValue={referralCode}
          maxLength={32}
          className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 font-normal uppercase"
          placeholder="QADAM-XXXX"
        />
      </label>

      <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
        {email ? (
          <>
            {kk ? "Аккаунт:" : "Аккаунт:"}{" "}
            <span className="font-semibold break-all text-slate-800">{email}</span>
          </>
        ) : (
          <span className="font-semibold text-amber-800">
            {kk ? "Демо-төлем: аккаунт қажет емес" : "Демо-оплата: аккаунт не нужен"}
          </span>
        )}
      </div>

      <fieldset className="mt-5">
        <legend className="text-sm font-semibold text-slate-700">
          {kk ? "Төлем әдісі" : "Способ оплаты"}
        </legend>
        <div
          role="radiogroup"
          aria-label={kk ? "Төлем әдісі" : "Способ оплаты"}
          className="mt-2 grid gap-2"
        >
          {methods.map(({ id, ru, kk: kkLabel, icon: Icon }) => {
            const selected = method === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setMethod(id)}
                className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition ${selected ? "border-indigo-400 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-200" : "border-slate-200 bg-white text-slate-700 hover:border-indigo-200"}`}
              >
                <Icon
                  size={19}
                  className={selected ? "text-indigo-600" : "text-slate-400"}
                  aria-hidden="true"
                />
                <span className="flex-1">{kk ? kkLabel : ru}</span>
                <span
                  aria-hidden="true"
                  className={`grid size-5 place-items-center rounded-full border ${selected ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300"}`}
                >
                  {selected && <Check size={12} strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <label className="mt-4 flex cursor-pointer items-start gap-2 text-xs leading-5 text-slate-600">
        <input
          type="checkbox"
          name="terms"
          required
          className="mt-0.5 size-4 shrink-0 accent-indigo-600"
        />
        <span>
          {kk
            ? "Жазылым шарттарымен келісемін және қайтару саясатын қабылдаймын."
            : "Принимаю условия подписки и политику возврата."}
        </span>
      </label>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-800"
        >
          {errors[error][lang]}
        </p>
      )}

      <button
        disabled={pending}
        className="mt-4 inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? (
          <>
            <LoaderCircle className="animate-spin" size={18} aria-hidden="true" />
            {kk ? "Төлем өңделуде…" : "Обрабатываем оплату…"}
          </>
        ) : (
          <>
            <LockKeyhole size={17} aria-hidden="true" />
            {kk ? "Төлеу" : "Оплатить"} {formatPrice(plan.price)}
          </>
        )}
      </button>

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-4 text-slate-500">
        <ShieldCheck size={14} className="mt-px shrink-0 text-emerald-600" aria-hidden="true" />
        <span>
          {mode === "demo"
            ? kk
              ? "Демо-төлем осы құрылғыда жазылымды бірден іске қосады. Төлемнен кейін дайындық беті автоматты түрде ашылады."
              : "Демо-оплата сразу активирует подписку на этом устройстве. После оплаты страница подготовки откроется автоматически."
            : kk
              ? "Жазылым аккаунтқа байланысады. Төлемнен кейін дайындық беті автоматты түрде ашылады."
              : "Подписка привязывается к аккаунту. После оплаты страница подготовки откроется автоматически."}
        </span>
      </p>
      <p className="mt-2 text-[11px] text-slate-400">
        {kk ? "Демо-режим: нақты ақша алынбайды." : "Демо-режим: реальные деньги не списываются."}
      </p>
    </form>
  );
}
