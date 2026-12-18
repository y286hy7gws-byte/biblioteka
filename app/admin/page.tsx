import { notFound } from "next/navigation";
import { connection } from "next/server";
import LanguageSwitcher from "@/components/language-switcher";
import { currentUser, isAdmin } from "@/lib/account";
import { getDb } from "@/lib/db";
import { resolveLanguage } from "@/lib/i18n-server";
import { issueRefund } from "./actions";

type Props = {
  searchParams: Promise<{ lang?: string | string[] }>;
};

export default async function QadamAdminPage({ searchParams }: Props) {
  await connection();
  if (!isAdmin(await currentUser())) notFound();
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  const kk = lang === "kk";
  const db = getDb();
  const [plans, codes] = await Promise.all([
    db.studyPlan.findMany({
      include: {
        user: {
          include: {
            payments: { where: { status: "PAID" }, take: 1, orderBy: { createdAt: "desc" } },
          },
        },
        tasks: true,
        refundRequest: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    db.referralCode.findMany({
      include: { owner: true, payments: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const planHeaders = kk
    ? ["Оқушы", "Төлем", "Жоспар", "Бұрын", "Қазір", "Қайтарым"]
    : ["Ученик", "Оплата", "План", "Было", "Стало", "Возврат"];
  const refHeaders = kk
    ? ["Код", "Иесі", "Төлемдер", "Төленетін сома", "Мәртебе"]
    : ["Код", "Владелец", "Оплаты", "Сумма к выплате", "Статус"];
  return (
    <main lang={lang} className="mx-auto max-w-6xl space-y-10 px-5 py-10">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-black">{kk ? "Qadam — әкімшілік" : "Qadam — админка"}</h1>
        <LanguageSwitcher lang={lang} size="sm" />
      </div>
      <section>
        <h2 className="mb-4 text-xl font-bold">{kk ? "Оқушылар" : "Ученики"}</h2>
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                {planHeaders.map((x) => (
                  <th className="p-3" key={x}>
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {plans.map((p) => (
                <tr className="border-t" key={p.id}>
                  <td className="p-3">
                    {p.user.name} · {p.user.email}
                  </td>
                  <td className="p-3">
                    {p.user.subscriptionUntil ? (kk ? "Төленді" : "Оплачено") : "—"}
                  </td>
                  <td className="p-3">
                    {p.tasks.length
                      ? Math.round(
                          (p.tasks.filter((t) => t.completedAt).length / p.tasks.length) * 100,
                        )
                      : 0}
                    %
                  </td>
                  <td className="p-3">{String(p.baselineTopicScores)}</td>
                  <td className="p-3">{p.finalAttemptId ?? "—"}</td>
                  <td className="p-3">
                    {p.refundRequest?.status ?? "—"}
                    {p.refundRequest?.status === "PENDING" && (
                      <form action={issueRefund} className="mt-2">
                        <input type="hidden" name="studyPlanId" value={p.id} />
                        <button className="rounded bg-rose-700 px-3 py-2 text-white">
                          {kk ? "Қайтарымды рәсімдеу" : "Оформить возврат"}
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h2 className="mb-4 text-xl font-bold">{kk ? "Рефералдар" : "Рефералы"}</h2>
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                {refHeaders.map((x) => (
                  <th className="p-3" key={x}>
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {codes.map((c) => {
                const due = c.payments.filter((p) => !p.paidOutAt && p.payoutAt <= new Date());
                return (
                  <tr className="border-t" key={c.id}>
                    <td className="p-3">{c.code}</td>
                    <td className="p-3">{c.owner.name}</td>
                    <td className="p-3">{c.payments.length}</td>
                    <td className="p-3">{due.reduce((s, p) => s + p.commission, 0)} ₸</td>
                    <td className="p-3">
                      {due.length
                        ? kk
                          ? "Төленуге тиіс"
                          : "К выплате"
                        : kk
                          ? "14 күн күтілуде"
                          : "Ожидание 14 дней"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
