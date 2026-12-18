import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { currentUser, hasSubscription } from "@/lib/account";
import { resolveLanguage } from "@/lib/i18n-server";
import { loadTest } from "@/lib/test-data";
import { parseSelection } from "@/lib/test";
import TestRunner from "./test-runner";

type Props = {
  params: Promise<{ variantId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  return { title: lang === "kk" ? "Сынақ · Qadam" : "Пробный тест · Qadam" };
}

async function TestContent({ params, searchParams }: Props) {
  await connection();
  const [{ variantId }, query] = await Promise.all([params, searchParams]);
  const lang = await resolveLanguage(query.lang);
  const kk = lang === "kk";
  const selection = parseSelection({ ...query, lang: query.lang ?? lang });

  if (!selection) {
    return (
      <Unavailable
        kk={kk}
        message={
          kk
            ? "Тапсыру тілін және екі түрлі бейіндік пәнді таңдаңыз."
            : "Выберите язык сдачи и два разных профильных предмета."
        }
      />
    );
  }

  let test;
  try {
    test = await loadTest(variantId, selection, hasSubscription(await currentUser()));
  } catch (error) {
    console.error("Failed to load test", error);
    return (
      <Unavailable
        kk={kk}
        message={
          kk
            ? "Тест жүктелмеді. Кейінірек қайталап көріңіз."
            : "Тест не загрузился. Попробуйте ещё раз чуть позже."
        }
      />
    );
  }

  if (!test)
    return (
      <Unavailable kk={kk} message={kk ? "Бұл сынақ қолжетімсіз." : "Этот пробник недоступен."} />
    );

  const subjects = test.subjects.map(({ code, name, questions }) => ({
    code,
    name,
    questions: questions.map(({ question }) => question),
  }));

  return (
    <TestRunner
      key={JSON.stringify([test.id, selection])}
      id={test.id}
      title={test.title}
      selection={selection}
      subjects={subjects}
    />
  );
}

function Unavailable({ kk, message }: { kk: boolean; message: string }) {
  return (
    <main id="main" lang={kk ? "kk" : "ru"} className="mx-auto max-w-xl px-5 py-20">
      <h1 className="text-2xl font-bold">{message}</h1>
      <Link
        href={`/?lang=${kk ? "kk" : "ru"}#start`}
        className="mt-5 inline-block font-semibold text-indigo-700 hover:underline"
      >
        {kk ? "Пәндерді таңдауға оралу" : "Вернуться к выбору предметов"}
      </Link>
    </main>
  );
}

export default function TestPage(props: Props) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto mt-16 h-48 max-w-3xl animate-pulse rounded-2xl bg-indigo-50" />
      }
    >
      <TestContent {...props} />
    </Suspense>
  );
}

export const instant = false;
