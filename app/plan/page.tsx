import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import LanguageSwitcher from "@/components/language-switcher";
import { currentUser } from "@/lib/account";
import { getDb } from "@/lib/db";
import { resolveLanguage } from "@/lib/i18n-server";
import { requestNow } from "@/lib/request-time";
import { completePlanTask, requestRefund } from "./actions";

type Props = {
  searchParams: Promise<{ lang?: string | string[] }>;
};

export default async function PlanPage({ searchParams }: Props) {
  await connection();
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  const kk = lang === "kk";
  const locale = kk ? "kk-KZ" : "ru-RU";
  const user = await currentUser();
  if (!user) redirect(`/account?lang=${lang}&returnTo=${encodeURIComponent("/plan")}`);
  const plan = await getDb().studyPlan.findFirst({
    where: { userId: user.id },
    include: {
      tasks: { orderBy: [{ day: "asc" }, { topic: "asc" }] },
      refundRequest: true,
    },
    orderBy: { startsAt: "desc" },
  });
  if (!plan)
    return (
      <main lang={lang} className="mx-auto max-w-3xl p-8">
        <div className="flex justify-end">
          <LanguageSwitcher lang={lang} size="sm" />
        </div>
        <h1 className="text-3xl font-bold">{kk ? "Дайындық жоспары" : "План подготовки"}</h1>
        <p className="mt-4">
          {kk
            ? "Жеке жоспар алу үшін бастапқы сынақты тапсырыңыз."
            : "Сдай стартовый пробник, чтобы получить персональный план."}
        </p>
      </main>
    );
  const done = plan.tasks.filter((task) => task.completedAt).length;
  const percent = plan.tasks.length ? Math.round((done / plan.tasks.length) * 100) : 0;
  const days = new Map<number, typeof plan.tasks>();
  for (const task of plan.tasks) days.set(task.day, [...(days.get(task.day) ?? []), task]);
  const finalOpen = requestNow() >= plan.finalAttemptAvailableAt.getTime();
  const finalAttempt = plan.finalAttemptId
    ? await getDb().testAttempt.findUnique({
        where: { id: plan.finalAttemptId },
        select: { finishedAt: true },
      })
    : null;
  const refundAvailable =
    !!finalAttempt &&
    percent >= 80 &&
    requestNow() <= finalAttempt.finishedAt.getTime() + 7 * 86400000 &&
    !plan.refundRequest;
  const streak = (() => {
    let n = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let d = 0; d < 30; d++) {
      const day = new Date(today);
      day.setDate(day.getDate() - d);
      if (
        plan.tasks.some(
          (t) => t.completedAt && new Date(t.completedAt).toDateString() === day.toDateString(),
        )
      )
        n++;
      else if (d) break;
    }
    return n;
  })();
  return (
    <main lang={lang} className="mx-auto max-w-4xl space-y-7 px-5 py-10">
      <header>
        <div className="flex justify-end">
          <LanguageSwitcher lang={lang} size="sm" />
        </div>
        <h1 className="text-3xl font-black">
          {kk ? "30 күндік жоспар" : "План на 30 дней"}
        </h1>
        <p className="mt-2 text-slate-600">
          {kk ? "Серия" : "Серия"}: {streak} {kk ? "күн" : "дн."} · {done}{" "}
          {kk ? "из" : "из"} {plan.tasks.length} {kk ? "тапсырма" : "задач"}
        </p>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-indigo-600" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-1 text-right text-sm font-bold">{percent}%</p>
      </header>
      {[...days].map(([day, tasks]) => (
        <section key={day} className="rounded-2xl border border-slate-200 p-5">
          <h2 className="text-lg font-bold">
            {kk ? "Күн" : "День"} {day}
          </h2>
          <ul className="mt-3 space-y-3">
            {tasks.map((task) => (
              <li key={task.id} className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold">{task.title}</p>
                  <p className="text-sm text-slate-500">{task.topic}</p>
                </div>
                {task.completedAt ? (
                  <span className="text-sm font-semibold text-emerald-700">
                    {kk ? "Орындалды" : "Выполнено"}
                  </span>
                ) : (
                  <form action={completePlanTask.bind(null, task.id)}>
                    <button className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-bold text-white">
                      {kk ? "Орындалды" : "Выполнено"}
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className="rounded-2xl bg-indigo-50 p-5">
        <h2 className="font-bold">{kk ? "Қорытынды сынақ" : "Итоговый пробник"}</h2>
        {finalOpen ? (
          plan.finalAttemptId ? (
            <Link
              className="mt-2 inline-block text-indigo-700 underline"
              href={`/result?plan=${plan.id}&lang=${lang}`}
            >
              {kk ? "Нәтижені көру" : "Посмотреть результат"}
            </Link>
          ) : (
            <Link
              className="mt-2 inline-block text-indigo-700 underline"
              href={`/test/free?final=${plan.id}&lang=${lang}`}
            >
              {kk ? "Қорытынды сынақты тапсыру" : "Пройти итоговый пробник"}
            </Link>
          )
        ) : (
          <p className="mt-2">
            {kk ? "Ашылады" : "Откроется"}{" "}
            {plan.finalAttemptAvailableAt.toLocaleDateString(locale)}.
          </p>
        )}
      </section>
      {refundAvailable && (
        <form action={requestRefund}>
          <button className="rounded-xl border border-rose-300 px-4 py-3 font-bold text-rose-700">
            {kk ? "Қайтарымды сұрату" : "Запросить возврат"}
          </button>
        </form>
      )}
      {plan.refundRequest && (
        <p>
          {kk ? "Қайтарым мәртебесі" : "Статус возврата"}: {plan.refundRequest.status}
        </p>
      )}
    </main>
  );
}
