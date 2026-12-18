import Link from "next/link";
import { currentUser } from "@/lib/account";
import { getDb } from "@/lib/db";
import { resolveLanguage } from "@/lib/i18n-server";

export default async function Exams() {
  const user = await currentUser();
  if (!user) return null;
  const lang = await resolveLanguage();
  const kk = lang === "kk";
  const rows = await getDb().testAttempt.findMany({
    where: { userId: user.id },
    orderBy: { finishedAt: "desc" },
    take: 30,
    include: { variant: { select: { titleRu: true, titleKk: true } } },
  });
  return (
    <>
      <h1 className="text-3xl font-black">{kk ? "Сынақтар" : "Пробники"}</h1>
      <div className="mt-6 divide-y rounded-2xl border border-slate-200 bg-white px-5">
        {rows.length ? (
          rows.map((a) => (
            <Link
              key={a.id}
              href={`/results/${a.id}`}
              className="flex justify-between py-4 font-semibold"
            >
              <span>
                {kk ? a.variant.titleKk || a.variant.titleRu : a.variant.titleRu}
                <small className="block text-xs font-normal text-slate-500">
                  {a.finishedAt.toLocaleDateString(kk ? "kk-KZ" : "ru-KZ")}
                </small>
              </span>
              <span>
                {a.score}/{a.maxScore}
              </span>
            </Link>
          ))
        ) : (
          <p className="py-6 text-slate-500">{kk ? "Әзірге сынақ жоқ" : "Пробников пока нет"}</p>
        )}
      </div>
    </>
  );
}

export const instant = false;
