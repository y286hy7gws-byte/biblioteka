import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { accountReturnTo, currentUser, hasSubscription, isAdmin } from "@/lib/account";
import { getDb } from "@/lib/db";
import AccountForm from "./account-form";
import { leaveAccount } from "./actions";

type Props = { searchParams: Promise<{ returnTo?: string | string[] }> };

async function Content({ searchParams }: Props) {
  await connection();
  const [query, user] = await Promise.all([searchParams, currentUser()]);
  const returnTo = accountReturnTo(query.returnTo);
  const attempts = user ? await getDb().testAttempt.findMany({
    where: { userId: user.id },
    orderBy: { finishedAt: "desc" },
    take: 20,
    select: { id: true, score: true, maxScore: true, variant: { select: { titleRu: true } } },
  }) : [];

  return (
    <main id="main" className="mx-auto max-w-md px-5 py-10">
      <Link href="/" className="text-sm font-semibold text-indigo-700 hover:underline">На главную</Link>
      <section className="mt-4 rounded-3xl border border-slate-200 bg-white p-6">
        {user ? (
          <>
            <h1 className="text-2xl font-bold">{user.name}</h1>
            <p className="mt-1 break-all text-sm text-slate-600">{user.email}</p>
            <p className="mt-4 text-sm font-semibold">
              {hasSubscription(user) && user.subscriptionUntil
                ? `Подписка активна до ${new Intl.DateTimeFormat("ru-KZ", { dateStyle: "medium", timeZone: "Asia/Almaty" }).format(user.subscriptionUntil)}`
                : "Подписка не активна"}
            </p>
            {returnTo !== "/account" && (
              <Link href={returnTo} className="mt-3 block text-sm font-semibold text-indigo-700 hover:underline">
                {returnTo.startsWith("/checkout") ? "Вернуться к оплате" : "К результатам"}
              </Link>
            )}
            {!hasSubscription(user) && (
              <Link href="/checkout?plan=base" className="mt-3 block text-sm font-semibold text-indigo-700 hover:underline">Оформить подписку</Link>
            )}
            {isAdmin(user) && <><Link href="/admin/import" className="mt-3 block text-sm font-semibold text-indigo-700 hover:underline">Импорт вариантов</Link><Link href="/admin/curriculum" className="mt-2 block text-sm font-semibold text-indigo-700 hover:underline">Curriculum Engine</Link><Link href="/admin/generation" className="mt-2 block text-sm font-semibold text-indigo-700 hover:underline">Банк заданий и генерация</Link></>}
            <form action={leaveAccount} className="mt-5">
              <button className="cursor-pointer rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50">Выйти</button>
            </form>
          </>
        ) : <AccountForm returnTo={returnTo} />}
      </section>
      {attempts.length > 0 && (
        <section className="mt-4 rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="font-bold">Последние результаты</h2>
          <ul className="mt-2 divide-y divide-slate-100">
            {attempts.map((attempt) => (
              <li key={attempt.id}>
                <Link href={`/results/${attempt.id}`} className="flex justify-between gap-2 py-2.5 text-sm font-semibold text-indigo-700 hover:underline">
                  {attempt.variant.titleRu}<span className="shrink-0">{attempt.score} / {attempt.maxScore}</span>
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
  return <Suspense><Content {...props} /></Suspense>;
}

export const instant = false;

