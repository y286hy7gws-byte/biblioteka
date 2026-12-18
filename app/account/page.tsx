import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import LanguageSwitcher from "@/components/language-switcher";
import { accountReturnTo, currentUser, hasSubscription, isAdmin } from "@/lib/account";
import { getDb } from "@/lib/db";
import { formatUntil } from "@/lib/format-date";
import { resolveLanguage } from "@/lib/i18n-server";
import AccountForm from "./account-form";
import { leaveAccount } from "./actions";

type Props = {
  searchParams: Promise<{
    returnTo?: string | string[];
    ref?: string | string[];
    lang?: string | string[];
  }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  return { title: lang === "kk" ? "Жеке кабинет · Qadam" : "Аккаунт · Qadam" };
}

async function Content({ searchParams }: Props) {
  await connection();
  const [query, user] = await Promise.all([searchParams, currentUser()]);
  const lang = await resolveLanguage(query.lang);
  const kk = lang === "kk";
  const returnTo = accountReturnTo(query.returnTo);
  const attempts = user
    ? await getDb().testAttempt.findMany({
        where: { userId: user.id },
        orderBy: { finishedAt: "desc" },
        take: 20,
        select: {
          id: true,
          score: true,
          maxScore: true,
          variant: { select: { titleRu: true, titleKk: true } },
        },
      })
    : [];

  return (
    <main id="main" lang={lang} className="mx-auto max-w-md px-5 py-10">
      <div className="flex items-center justify-between gap-3">
        <Link
          href={`/?lang=${lang}`}
          className="text-sm font-semibold text-indigo-700 hover:underline"
        >
          {kk ? "Басты бетке" : "На главную"}
        </Link>
        <LanguageSwitcher lang={lang} size="sm" />
      </div>
      <section className="mt-4 rounded-3xl border border-slate-200 bg-white p-6">
        {user ? (
          <>
            <h1 className="text-2xl font-bold">{user.name}</h1>
            <p className="mt-1 break-all text-sm text-slate-600">{user.email}</p>
            <p className="mt-4 text-sm font-semibold">
              {hasSubscription(user) && user.subscriptionUntil
                ? kk
                  ? `Жазылым ${formatUntil(user.subscriptionUntil, "kk")} дейін белсенді`
                  : `Подписка активна до ${formatUntil(user.subscriptionUntil, "ru")}`
                : kk
                  ? "Жазылым белсенді емес"
                  : "Подписка не активна"}
            </p>
            {returnTo !== "/account" && (
              <Link
                href={returnTo}
                className="mt-3 block text-sm font-semibold text-indigo-700 hover:underline"
              >
                {returnTo.startsWith("/checkout")
                  ? kk
                    ? "Төлемге оралу"
                    : "Вернуться к оплате"
                  : returnTo === "/app"
                    ? kk
                      ? "Оқу кабинетіне"
                      : "В учебный кабинет"
                    : kk
                      ? "Нәтижелерге"
                      : "К результатам"}
              </Link>
            )}
            {!hasSubscription(user) && (
              <Link
                href={`/checkout?plan=base&lang=${lang}`}
                className="mt-3 block text-sm font-semibold text-indigo-700 hover:underline"
              >
                {kk ? "Жазылымды рәсімдеу" : "Оформить подписку"}
              </Link>
            )}
            <Link
              href={`/app?lang=${lang}`}
              className="mt-3 block text-sm font-semibold text-indigo-700 hover:underline"
            >
              {kk ? "Оқу кабинеті" : "Учебный кабинет"}
            </Link>
            {isAdmin(user) && (
              <>
                <Link
                  href={`/admin/import?lang=${lang}`}
                  className="mt-3 block text-sm font-semibold text-indigo-700 hover:underline"
                >
                  {kk ? "Нұсқаларды импорттау" : "Импорт вариантов"}
                </Link>
                <Link
                  href={`/admin/curriculum?lang=${lang}`}
                  className="mt-2 block text-sm font-semibold text-indigo-700 hover:underline"
                >
                  Curriculum Engine
                </Link>
                <Link
                  href={`/admin/generation?lang=${lang}`}
                  className="mt-2 block text-sm font-semibold text-indigo-700 hover:underline"
                >
                  {kk ? "Тапсырмалар банкі және генерация" : "Банк заданий и генерация"}
                </Link>
              </>
            )}
            <form action={leaveAccount} className="mt-5">
              <button className="cursor-pointer rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50">
                {kk ? "Шығу" : "Выйти"}
              </button>
            </form>
          </>
        ) : (
          <AccountForm
            lang={lang}
            returnTo={returnTo}
            referralCode={typeof query.ref === "string" ? query.ref : ""}
          />
        )}
      </section>
      {attempts.length > 0 && (
        <section className="mt-4 rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="font-bold">{kk ? "Соңғы нәтижелер" : "Последние результаты"}</h2>
          <ul className="mt-2 divide-y divide-slate-100">
            {attempts.map((attempt) => (
              <li key={attempt.id}>
                <Link
                  href={`/results/${attempt.id}?lang=${lang}`}
                  className="flex justify-between gap-2 py-2.5 text-sm font-semibold text-indigo-700 hover:underline"
                >
                  {kk
                    ? attempt.variant.titleKk || attempt.variant.titleRu
                    : attempt.variant.titleRu}
                  <span className="shrink-0">
                    {attempt.score} / {attempt.maxScore}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

export default function AccountPage(props: Props) {
  return (
    <Suspense>
      <Content {...props} />
    </Suspense>
  );
}

export const instant = false;
