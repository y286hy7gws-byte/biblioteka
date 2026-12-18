"use client";

import { useActionState, useState } from "react";
import type { Language } from "@/lib/i18n";
import { submitAccount } from "./actions";

const texts = {
  ru: {
    errors: {
      invalid: "Проверьте email, имя и длину пароля.",
      credentials: "Неверный email или пароль.",
      duplicate: "Этот email уже зарегистрирован.",
      failed: "Не удалось выполнить запрос. Попробуйте ещё раз.",
      missing: "Заполните все поля.",
    },
    createTitle: "Создать аккаунт",
    loginTitle: "Войти в Qadam",
    name: "Имя",
    email: "Email",
    password: "Пароль",
    passwordHint: "От 12 до 128 символов",
    wait: "Подождите…",
    register: "Зарегистрироваться",
    login: "Войти",
    hasAccount: "Уже есть аккаунт? Войти",
    create: "Создать аккаунт",
  },
  kk: {
    errors: {
      invalid: "Email, аты-жөні және құпиясөз ұзындығын тексеріңіз.",
      credentials: "Email немесе құпиясөз дұрыс емес.",
      duplicate: "Бұл email тіркелген.",
      failed: "Сұранысты орындау мүмкін болмады. Қайталап көріңіз.",
      missing: "Барлық өрістерді толтырыңыз.",
    },
    createTitle: "Тіркелу",
    loginTitle: "Qadam-ға кіру",
    name: "Аты-жөні",
    email: "Email",
    password: "Құпиясөз",
    passwordHint: "12-ден 128 таңбаға дейін",
    wait: "Күте тұрыңыз…",
    register: "Тіркелу",
    login: "Кіру",
    hasAccount: "Тіркелгіңіз бар ма? Кіру",
    create: "Тіркелу",
  },
};

export default function AccountForm({
  lang,
  returnTo,
  referralCode,
}: {
  lang: Language;
  returnTo: string;
  referralCode: string;
}) {
  const t = texts[lang];
  const kk = lang === "kk";
  const [register, setRegister] = useState(false);
  const [error, action, pending] = useActionState(submitAccount, null);
  const field = "mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5";
  const errorText = error ? (t.errors as Record<string, string>)[error] ?? t.errors.failed : null;
  return (
    <>
      <h1 className="text-2xl font-bold">{register ? t.createTitle : t.loginTitle}</h1>
      <form action={action} className="mt-5 grid gap-4">
        <input type="hidden" name="mode" value={register ? "register" : "login"} />
        <input type="hidden" name="returnTo" value={returnTo} />
        <input type="hidden" name="referralCode" value={referralCode} />
        {register && (
          <label className="text-sm font-semibold">
            {t.name}
            <input name="name" autoComplete="name" required maxLength={80} className={field} />
          </label>
        )}
        <label className="text-sm font-semibold">
          {t.email}
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            className={field}
          />
        </label>
        <label className="text-sm font-semibold">
          {t.password}
          <input
            name="password"
            type="password"
            autoComplete={register ? "new-password" : "current-password"}
            required
            minLength={12}
            maxLength={128}
            className={field}
          />
          {register && (
            <span className="mt-1 block font-normal text-slate-600">{t.passwordHint}</span>
          )}
        </label>
        {errorText && (
          <p role="alert" className="text-sm text-rose-700">
            {errorText}
          </p>
        )}
        <button
          disabled={pending}
          className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-60"
        >
          {pending ? t.wait : register ? t.register : t.login}
        </button>
      </form>
      <button
        type="button"
        disabled={pending}
        onClick={() => setRegister(!register)}
        className="mt-4 cursor-pointer text-sm font-semibold text-indigo-700 hover:underline"
      >
        {register ? t.hasAccount : t.create}
      </button>
      <p className="sr-only">{kk ? "Форма кіру" : "Форма входа"}</p>
    </>
  );
}
