import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowUpRight, CheckCircle2, TrendingUp } from "lucide-react";
import PlatformShell from "@/components/platform-shell";
import { resolveLanguage } from "@/lib/i18n-server";

type Props = {
  searchParams: Promise<{ lang?: string | string[] }>;
};

export const instant = false;

const scores = [86, 98, 105, 112, 118];
const topics = {
  ru: [
    { name: "Электромагнитная индукция", score: 48, delta: "−6" },
    { name: "Тригонометрия", score: 62, delta: "−4" },
    { name: "Оптика и квантовая физика", score: 74, delta: "−2" },
    { name: "Механика", score: 94, delta: "+3" },
    { name: "Логарифмы", score: 96, delta: "+5" },
  ],
  kk: [
    { name: "Электромагниттік индукция", score: 48, delta: "−6" },
    { name: "Тригонометрия", score: 62, delta: "−4" },
    { name: "Оптика және кванттық физика", score: 74, delta: "−2" },
    { name: "Механика", score: 94, delta: "+3" },
    { name: "Логарифмдер", score: 96, delta: "+5" },
  ],
};
const universities = {
  ru: [
    { name: "AITU", score: 110, status: "Проходной балл достигнут", good: true },
    { name: "КБТУ", score: 122, status: "Нужно набрать ещё 4 балла", good: false },
    { name: "Satbayev University", score: 102, status: "Проходной балл достигнут", good: true },
  ],
  kk: [
    { name: "AITU", score: 110, status: "Өту балына жетті", good: true },
    { name: "КБТУ", score: 122, status: "Тағы 4 балл жинау керек", good: false },
    { name: "Satbayev University", score: 102, status: "Өту балына жетті", good: true },
  ],
};

const copy = {
  ru: {
    lastResult: "Последний результат",
    growth: "+32 балла за 5 пробников",
    test: "Тест",
    weakTopics: "Слабые темы",
    weakHint: "Начни с тем, где теряешь больше баллов",
    trainWeak: "Тренировать слабые темы",
    grantChances: "Шансы на грант",
    grantHint: "Ориентир по проходным баллам выбранных вузов",
    points: "баллов",
    calcNote:
      "Расчёт носит ориентировочный характер. Проходные баллы зависят от конкурса и выбранной специальности.",
  },
  kk: {
    lastResult: "Соңғы нәтиже",
    growth: "5 сынақта +32 балл",
    test: "Тест",
    weakTopics: "Нашар тақырыптар",
    weakHint: "Балл жоғалтатын тақырыптардан баста",
    trainWeak: "Нашар тақырыптарды жаттықтыру",
    grantChances: "Грант алу мүмкіндігі",
    grantHint: "Таңдалған жоғары оқу орындарының өту балдары бойынша бағдар",
    points: "балл",
    calcNote:
      "Есептеу шамамен алынған. Өту балдары конкурс пен таңдалған мамандыққа байланысты.",
  },
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  return { title: lang === "kk" ? "Талдау және грант · Qadam" : "Аналитика и грант · Qadam" };
}

export default async function AnalyticsPage({ searchParams }: Props) {
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  const t = copy[lang];
  return (
    <PlatformShell
      titleRu="Аналитика и грант"
      titleKk="Талдау және грант"
      subtitleRu="Следи за прогрессом и планируй подготовку к гранту"
      subtitleKk="Прогресті бақылап, грантқа дайындықты жоспарла"
      initialLang={lang}
    >
      <div className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500">{t.lastResult}</p>
              <h2 className="mt-2 text-4xl font-bold">
                118 <span className="text-lg font-semibold text-slate-400">/ 140</span>
              </h2>
              <p className="mt-1 text-sm font-semibold text-emerald-700">{t.growth}</p>
            </div>
            <TrendingUp className="text-emerald-600" />
          </div>
          <div className="mt-8 flex h-52 items-end gap-3 border-b border-slate-200 px-1">
            {scores.map((score, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <span className="text-xs font-bold">{score}</span>
                <div
                  className="w-full max-w-12 rounded-t-lg bg-indigo-600"
                  style={{ height: `${(score / 140) * 100}%` }}
                />
                <span className="mb-2 text-xs text-slate-500">
                  {t.test} {i + 1}
                </span>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7">
          <h2 className="text-lg font-bold">{t.weakTopics}</h2>
          <p className="mt-1 text-sm text-slate-500">{t.weakHint}</p>
          <ul className="mt-5 space-y-5">
            {topics[lang].map((topic) => (
              <li key={topic.name}>
                <div className="flex justify-between gap-3 text-sm">
                  <span className="font-semibold">{topic.name}</span>
                  <span className="font-bold text-slate-700">
                    {topic.score}%{" "}
                    <span
                      className={topic.delta.startsWith("−") ? "text-rose-600" : "text-emerald-600"}
                    >
                      {topic.delta}
                    </span>
                  </span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-600"
                    style={{ width: `${topic.score}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <Link
            href="/practice"
            className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-indigo-700"
          >
            {t.trainWeak} <ArrowUpRight size={16} />
          </Link>
        </section>
      </div>
      <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 sm:p-7">
        <h2 className="text-lg font-bold">{t.grantChances}</h2>
        <p className="mt-1 text-sm text-slate-500">{t.grantHint}</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {universities[lang].map((uni) => (
            <article key={uni.name} className="rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">{uni.name}</h3>
                {uni.good ? (
                  <CheckCircle2 size={18} className="text-emerald-600" />
                ) : (
                  <AlertTriangle size={18} className="text-amber-600" />
                )}
              </div>
              <p className="mt-4 text-2xl font-bold">
                {uni.score}
                <span className="ml-1 text-sm font-medium text-slate-400">{t.points}</span>
              </p>
              <p className={`mt-1 text-sm ${uni.good ? "text-emerald-700" : "text-amber-700"}`}>
                {uni.status}
              </p>
            </article>
          ))}
        </div>
        <p className="mt-4 text-xs leading-5 text-slate-500">{t.calcNote}</p>
      </section>
    </PlatformShell>
  );
}
