import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import LanguageSwitcher from "@/components/language-switcher";
import { currentUser, hasSubscription } from "@/lib/account";
import { getDb } from "@/lib/db";
import { resolveLanguage } from "@/lib/i18n-server";
import { mandatorySubjects } from "@/lib/test";
import VariantStart from "./variant-start";

type Props = { searchParams: Promise<{ lang?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  return { title: lang === "kk" ? "ҰБТ нұсқалары · Qadam" : "Варианты ЕНТ · Qadam" };
}

async function Catalog({ searchParams }: Props) {
  await connection();
  const [query, user] = await Promise.all([searchParams, currentUser()]);
  const [variants, subjectPairs] = await Promise.all([
    getDb().variant.findMany({
      select: {
        id: true,
        isFree: true,
        titleRu: true,
        titleKk: true,
        questions: { distinct: ["subjectId"], select: { subject: { select: { code: true } } } },
      },
      orderBy: { createdAt: "desc" },
    }),
    getDb().subjectPair.findMany({ where: { isActive: true }, orderBy: { nameRu: "asc" } }),
  ]);
  const lang = await resolveLanguage(query.lang);
  const kk = lang === "kk";
  const premium = hasSubscription(user);
  return (
    <main id="main" lang={lang} className="mx-auto max-w-3xl px-5 py-10">
      <div className="flex items-center justify-between gap-3">
        <Link href={`/?lang=${lang}`} className="text-sm font-semibold text-indigo-700 hover:underline">
          {kk ? "Басты бетке" : "На главную"}
        </Link>
        <LanguageSwitcher lang={lang} size="sm" />
      </div>
      <h1 className="mt-4 text-3xl font-bold">{kk ? "ҰБТ нұсқалары" : "Варианты ЕНТ"}</h1>
      <div className="mt-5 grid gap-3">
        {variants.map((variant) => {
          const codes = new Set(variant.questions.map((row) => row.subject.code));
          const pairs = subjectPairs.filter(
            (pair) => codes.has(pair.subject1Code) && codes.has(pair.subject2Code),
          );
          if (!pairs.length || mandatorySubjects.some((code) => !codes.has(code))) return null;
          const accessible = variant.isFree || premium;
          return (
            <article key={variant.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <h2 className="font-bold">
                {kk ? variant.titleKk || variant.titleRu : variant.titleRu}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {variant.isFree
                  ? kk
                    ? "Тегін"
                    : "Бесплатный"
                  : kk
                    ? "Жазылым бойынша"
                    : "По подписке"}
              </p>
              {accessible ? (
                <VariantStart id={variant.id} pairs={pairs} lang={lang} />
              ) : (
                <Link
                  href={`/checkout?plan=base&lang=${lang}`}
                  className="mt-2 inline-block text-sm font-semibold text-indigo-700 hover:underline"
                >
                  {kk ? "Жазылымды рәсімдеу" : "Оформить подписку"}
                </Link>
              )}
            </article>
          );
        })}
        {!variants.length && (
          <p className="rounded-xl bg-white p-5 text-slate-600">
            {kk ? "Әзірге нұсқалар жоқ." : "Вариантов пока нет."}
          </p>
        )}
      </div>
    </main>
  );
}
export default function VariantsPage(props: Props) {
  return (
    <Suspense>
      <Catalog {...props} />
    </Suspense>
  );
}
export const instant = false;
