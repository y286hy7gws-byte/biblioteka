"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { Language } from "@/lib/i18n";
import { importVariant } from "./actions";

export default function ImportForm({ lang }: { lang: Language }) {
  const kk = lang === "kk";
  const [state, action, pending] = useActionState(importVariant, null);
  const [json, setJson] = useState("");
  const field = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5";
  return (
    <form action={action} className="mt-5 grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">
          {kk ? "Орысша атауы" : "Название на русском"}
          <input className={field} name="titleRu" required maxLength={160} />
        </label>
        <label className="text-sm font-semibold">
          {kk ? "Қазақша атауы" : "Название на казахском"}
          <input className={field} name="titleKk" required maxLength={160} />
        </label>
      </div>
      <label className="text-sm font-semibold">
        {kk ? "Қолжетімділік" : "Доступ"}
        <select className={field} name="access" defaultValue="paid">
          <option value="paid">{kk ? "Ақылы" : "Платный"}</option>
          <option value="free">{kk ? "Тегін" : "Бесплатный"}</option>
        </select>
      </label>
      <label className="text-sm font-semibold">
        {kk ? "Сұрақтардың JSON массиві" : "JSON-массив вопросов"}
        <textarea
          className={`${field} font-mono text-xs`}
          name="questions"
          rows={13}
          spellCheck={false}
          required
          value={json}
          onChange={(event) => setJson(event.target.value)}
        />
      </label>
      {state && "error" in state && (
        <p role="alert" className="text-sm text-rose-700">
          {state.error}
        </p>
      )}
      {state && "id" in state && (
        <p role="status" className="text-sm text-emerald-700">
          {kk ? "Нұсқа сақталды. Жүктелген сұрақтар" : "Вариант сохранён. Загружено вопросов"} —{" "}
          {state.count}.{" "}
          <Link href={`/variants?lang=${lang}`} className="font-semibold underline">
            {kk ? "Каталогты ашу" : "Открыть каталог"}
          </Link>
        </p>
      )}
      <button
        disabled={pending}
        className="justify-self-start cursor-pointer rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-60"
      >
        {pending
          ? kk
            ? "Импортталып жатыр…"
            : "Импортируем…"
          : kk
            ? "Нұсқаны жүктеу"
            : "Загрузить вариант"}
      </button>
    </form>
  );
}
