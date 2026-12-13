import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { currentUser, hasSubscription } from "@/lib/account";
import { getDb } from "@/lib/db";
import { mandatorySubjects, profileSubjects } from "@/lib/test";
import VariantStart from "./variant-start";

type Props = { searchParams: Promise<{ lang?: string | string[] }> };

async function Catalog({ searchParams }: Props) {
  await connection();
  const [query, user] = await Promise.all([searchParams, currentUser()]);
  const variants = await getDb().variant.findMany({
    select: {
      id: true, isFree: true, titleRu: true, titleKk: true,
      questions: { distinct: ["subjectId"], select: { subject: { select: { code: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  const lang = query.lang === "kk" ? "kk" : "ru";
  const kk = lang === "kk";
  const premium = hasSubscription(user);
  return (
    <main id="main" lang={lang} className="mx-auto max-w-3xl px-5 py-10">
      <Link href="/" className="text-sm font-semibold text-indigo-700 hover:underline">{kk ? "Басты бетке" : "На главную"}</Link>
      <h1 className="mt-4 text-3xl font-bold">{kk ? "ҰБТ нұсқалары" : "Варианты ЕНТ"}</h1>
      <div className="mt-5 grid gap-3">
        {variants.map((variant) => {
          const codes = new Set(variant.questions.map(({ subject }) => subject.code));
          const profiles = profileSubjects.filter(({ code }) => codes.has(code)).map(({ code }) => code);
          if (profiles.length < 2 || mandatorySubjects.some((code) => !codes.has(code))) return null;
          const accessible = variant.isFree || premium;
          return (
            <article key={variant.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <h2 className="font-bold">{kk ? variant.titleKk : variant.titleRu}</h2>
              <p className="mt-1 text-sm text-slate-600">{variant.isFree ? (kk ? "Тегін" : "Бесплатный") : (kk ? "Жазылым бойынша" : "По подписке")}</p>
              {accessible ? <VariantStart id={variant.id} codes={profiles} lang={lang} /> : (
                <Link href={`/checkout?plan=base&lang=${lang}`} className="mt-2 inline-block text-sm font-semibold text-indigo-700 hover:underline">
                  {kk ? "Жазылымды рәсімдеу" : "Оформить подписку"}
                </Link>
              )}
            </article>
          );
        })}
      </div>
    </main>
  );
}

export default function VariantsPage(props: Props) {
  return <Suspense><Catalog {...props} /></Suspense>;
}

export const instant = false;

