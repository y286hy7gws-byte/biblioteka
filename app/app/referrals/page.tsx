import { currentUser } from "@/lib/account";
import { getDb } from "@/lib/db";
import { resolveLanguage } from "@/lib/i18n-server";
import Link from "next/link";

export const instant = false;

export default async function ReferralsPage() {
  const user = await currentUser();
  const lang = await resolveLanguage();
  const kk = lang === "kk";
  const locale = kk ? "kk-KZ" : "ru-KZ";
  if (!user)
    return (
      <p className="rounded-xl bg-rose-50 p-4 text-rose-700">
        {kk
          ? "Профильді жүктеу мүмкін болмады. Қайта кіріңіз."
          : "Не удалось загрузить профиль. Войдите снова."}
      </p>
    );
  const code = user.referralCode ?? "";
  const [invited, payments] = await Promise.all([
    getDb().user.findMany({
      where: { referredById: user.id },
      select: { id: true, name: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    }),
    getDb().referralPayment.findMany({
      where: { referralCode: { ownerId: user.id } },
      orderBy: { paidAt: "desc" },
    }),
  ]);
  const url = `${process.env.AUTH_URL ?? "http://localhost:3000"}/account?ref=${code}`;
  const commission = Number(process.env.REFERRAL_COMMISSION_PERCENT ?? "20");
  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-black">
          {kk ? "Достарыңды шақыр" : "Приглашайте друзей"}
        </h1>
        <p className="mt-2 text-slate-600">
          {kk
            ? `Сыйақы — расталған төлемдердің ${commission}%.`
            : `Вознаграждение — ${commission}% от подтверждённых оплат.`}
        </p>
      </header>
      <article className="rounded-2xl border bg-white p-5">
        <p className="text-sm text-slate-500">{kk ? "Сіздің кодыңыз" : "Ваш код"}</p>
        <p className="mt-1 text-2xl font-black">
          {code || (kk ? "Код әлі жасалмаған" : "Код ещё не создан")}
        </p>
        <p className="mt-2 break-all text-indigo-700">{url}</p>
      </article>
      <div className="grid gap-4 sm:grid-cols-3">
        <article className="rounded-xl border bg-white p-5">
          <p className="text-sm text-slate-500">{kk ? "Шақырылғандар" : "Приглашено"}</p>
          <strong className="text-2xl">{invited.length}</strong>
        </article>
        <article className="rounded-xl border bg-white p-5">
          <p className="text-sm text-slate-500">{kk ? "Төлемдер" : "Оплат"}</p>
          <strong className="text-2xl">{payments.length}</strong>
        </article>
        <article className="rounded-xl border bg-white p-5">
          <p className="text-sm text-slate-500">{kk ? "Есептелді" : "Начислено"}</p>
          <strong className="text-2xl">
            {payments.reduce((sum, p) => sum + p.commission, 0).toLocaleString(locale)} ₸
          </strong>
        </article>
      </div>
      <div className="rounded-xl border bg-white p-5">
        <h2 className="font-bold">
          {kk ? "Шақырылғандардың төлем тарихы" : "История оплат приглашённых"}
        </h2>
        {payments.length ? (
          <ul className="mt-3 divide-y">
            {payments.map((p) => (
              <li className="flex justify-between py-3" key={p.id}>
                <span>{p.paidAt.toLocaleDateString(locale)}</span>
                <span>
                  {p.amountPaid.toLocaleString(locale)} ₸ ·{" "}
                  {kk ? "комиссия" : "комиссия"} {p.commission.toLocaleString(locale)} ₸
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-slate-500">
            {kk
              ? "Әзірге расталған төлемдер жоқ. Бастау үшін сілтемені бөлісіңіз."
              : "Пока нет подтверждённых оплат. Поделитесь ссылкой, чтобы начать."}
          </p>
        )}
      </div>
      <Link className="text-indigo-700 underline" href="/app">
        {kk ? "Кабинетке оралу" : "Вернуться в кабинет"}
      </Link>
    </section>
  );
}
