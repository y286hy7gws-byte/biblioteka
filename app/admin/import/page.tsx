import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import LanguageSwitcher from "@/components/language-switcher";
import { currentUser, isAdmin } from "@/lib/account";
import { resolveLanguage } from "@/lib/i18n-server";
import { mandatorySubjects, profileSubjects } from "@/lib/test";
import ImportForm from "./import-form";

type Props = {
  searchParams: Promise<{ lang?: string | string[] }>;
};

async function Content({ searchParams }: Props) {
  if (!isAdmin(await currentUser())) notFound();
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  const kk = lang === "kk";
  return (
    <main id="main" lang={lang} className="mx-auto max-w-3xl px-5 py-10">
      <div className="flex items-center justify-between gap-3">
        <Link href={`/account?lang=${lang}`} className="text-sm font-semibold text-indigo-700 hover:underline">
          {kk ? "Аккаунт" : "Аккаунт"}
        </Link>
        <LanguageSwitcher lang={lang} size="sm" />
      </div>
      <h1 className="mt-4 text-3xl font-bold">
        {kk ? "ҰБТ нұсқасын импорттау" : "Импорт варианта ЕНТ"}
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        {kk
          ? "Үш міндетті және кемінде екі бейіндік пән бойынша сұрақтар қосыңыз. Пән ішіндегі сұрақтар тәртібі массивтен алынады."
          : "Добавьте вопросы по трём обязательным и хотя бы двум профильным предметам. Порядок вопросов внутри предмета берётся из массива."}
      </p>
      <details className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-sm">
        <summary className="cursor-pointer font-semibold">
          {kk ? "Сұрақ өрістері және пән кодтары" : "Поля вопроса и коды предметов"}
        </summary>
        <p className="mt-2 break-words">
          {kk ? "Міндетті" : "Обязательные"} — {mandatorySubjects.join(", ")}.
        </p>
        <p className="mt-1 break-words">
          {kk ? "Бейіндік" : "Профильные"} — {profileSubjects.map(({ code }) => code).join(", ")}.
        </p>
        <p className="mt-1">
          {kk ? (
            <>
              Ортақ контекст үшін <code>group</code> қосыңыз: <code>key</code>,{" "}
              <code>contextTextRu</code>, <code>contextTextKk</code> немесе <code>imageUrl</code>.
              Топтың келесі сұрақтарында сол <code>key</code> жеткілікті.
            </>
          ) : (
            <>
              Для общего контекста добавьте <code>group</code> с полями <code>key</code>,{" "}
              <code>contextTextRu</code>, <code>contextTextKk</code> или <code>imageUrl</code>. В
              следующих вопросах группы достаточно того же <code>key</code>.
            </>
          )}
        </p>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-100 p-3 text-xs">
          {JSON.stringify(
            {
              subjectCode: "math",
              type: "SINGLE",
              textRu: "Сколько будет 2 + 2?",
              textKk: "2 + 2 нешеге тең?",
              optionsRu: [
                { id: "a", text: "4" },
                { id: "b", text: "5" },
              ],
              optionsKk: [
                { id: "a", text: "4" },
                { id: "b", text: "5" },
              ],
              correctOptionIds: ["a"],
              explanationRu: "2 + 2 = 4",
              explanationKk: "2 + 2 = 4",
            },
            null,
            2,
          )}
        </pre>
      </details>
      <ImportForm lang={lang} />
    </main>
  );
}

export default function ImportPage(props: Props) {
  return (
    <Suspense>
      <Content {...props} />
    </Suspense>
  );
}

export const instant = false;
