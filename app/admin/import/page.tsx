import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { currentUser, isAdmin } from "@/lib/account";
import { mandatorySubjects, profileSubjects } from "@/lib/test";
import ImportForm from "./import-form";

async function Content() {
  if (!isAdmin(await currentUser())) notFound();
  return (
    <main id="main" className="mx-auto max-w-3xl px-5 py-10">
      <Link href="/account" className="text-sm font-semibold text-indigo-700 hover:underline">Аккаунт</Link>
      <h1 className="mt-4 text-3xl font-bold">Импорт варианта ЕНТ</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">Добавьте вопросы по трём обязательным и хотя бы двум профильным предметам. Порядок вопросов внутри предмета берётся из массива.</p>
      <details className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-sm">
        <summary className="cursor-pointer font-semibold">Поля вопроса и коды предметов</summary>
        <p className="mt-2 break-words">Обязательные — {mandatorySubjects.join(", ")}.</p>
        <p className="mt-1 break-words">Профильные — {profileSubjects.map(({ code }) => code).join(", ")}.</p>
        <p className="mt-1">Для общего контекста добавьте <code>group</code> с полями <code>key</code>, <code>contextTextRu</code>, <code>contextTextKk</code> или <code>imageUrl</code>. В следующих вопросах группы достаточно того же <code>key</code>.</p>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-100 p-3 text-xs">{JSON.stringify({
          subjectCode: "math", type: "SINGLE", textRu: "Сколько будет 2 + 2?", textKk: "2 + 2 нешеге тең?",
          optionsRu: [{ id: "a", text: "4" }, { id: "b", text: "5" }],
          optionsKk: [{ id: "a", text: "4" }, { id: "b", text: "5" }],
          correctOptionIds: ["a"], explanationRu: "2 + 2 = 4", explanationKk: "2 + 2 = 4",
        }, null, 2)}</pre>
      </details>
      <ImportForm />
    </main>
  );
}

export default function ImportPage() {
  return <Suspense><Content /></Suspense>;
}

export const instant = false;

