"use client";

import { useActionState, useState } from "react";
import { submitAccount } from "./actions";

const errors = {
  invalid: "Проверьте email, имя и длину пароля.",
  credentials: "Неверный email или пароль.",
  duplicate: "Этот email уже зарегистрирован.",
  failed: "Не удалось выполнить запрос. Попробуйте ещё раз.",
};

export default function AccountForm({ returnTo }: { returnTo: string }) {
  const [register, setRegister] = useState(false);
  const [error, action, pending] = useActionState(submitAccount, null);
  const field = "mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5";
  return (
    <>
      <h1 className="text-2xl font-bold">{register ? "Создать аккаунт" : "Войти в Qadam"}</h1>
      <form action={action} className="mt-5 grid gap-4">
        <input type="hidden" name="mode" value={register ? "register" : "login"} />
        <input type="hidden" name="returnTo" value={returnTo} />
        {register && <label className="text-sm font-semibold">Имя<input name="name" autoComplete="name" required maxLength={80} className={field} /></label>}
        <label className="text-sm font-semibold">Email<input name="email" type="email" autoComplete="email" required maxLength={254} className={field} /></label>
        <label className="text-sm font-semibold">
          Пароль
          <input name="password" type="password" autoComplete={register ? "new-password" : "current-password"} required minLength={12} maxLength={128} className={field} />
          {register && <span className="mt-1 block font-normal text-slate-600">От 12 до 128 символов</span>}
        </label>
        {error && <p role="alert" className="text-sm text-rose-700">{errors[error]}</p>}
        <button disabled={pending} className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-60">
          {pending ? "Подождите…" : register ? "Зарегистрироваться" : "Войти"}
        </button>
      </form>
      <button type="button" disabled={pending} onClick={() => setRegister(!register)} className="mt-4 cursor-pointer text-sm font-semibold text-indigo-700 hover:underline">
        {register ? "Уже есть аккаунт? Войти" : "Создать аккаунт"}
      </button>
    </>
  );
}
