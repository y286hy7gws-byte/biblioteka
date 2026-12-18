"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  BookOpen,
  Check,
  ClipboardList,
  Clock3,
  PartyPopper,
  Sparkles,
  Trophy,
} from "lucide-react";
import PlatformShell from "@/components/platform-shell";

const initialMissions = [
  {
    id: "m1",
    titleRu: "Математика: 15 задач на логарифмы",
    titleKk: "Математика: логарифмге арналған 15 есеп",
    tagRu: "Практика",
    tagKk: "Жаттығу",
    tagColor: "bg-indigo-50 text-indigo-700",
    durationRu: "24 мин",
    durationKk: "24 мин",
    xp: "+25 XP",
    done: true,
    href: "/practice",
  },
  {
    id: "m2",
    titleRu: "Работа над ошибками: 4 вопроса из Варианта №12",
    titleKk: "Қатемен жұмыс: №12 нұсқадағы 4 сұрақ",
    tagRu: "Ошибки",
    tagKk: "Қателер",
    tagColor: "bg-rose-50 text-rose-700",
    durationRu: "15 мин",
    durationKk: "15 мин",
    xp: "+20 XP",
    done: false,
    href: "/practice",
  },
  {
    id: "m3",
    titleRu: "История Казахстана: блиц 10 дат",
    titleKk: "Қазақстан тарихы: 10 күннен блиц",
    tagRu: "Теория",
    tagKk: "Теория",
    tagColor: "bg-amber-50 text-amber-700",
    durationRu: "10 мин",
    durationKk: "10 мин",
    xp: "+15 XP",
    done: false,
    href: "/notes",
  },
];

const subjects = [
  {
    nameRu: "История Казахстана",
    nameKk: "Қазақстан тарихы",
    score: 17,
    max: 20,
    pct: 85,
    bar: "bg-emerald-500",
  },
  {
    nameRu: "Мат. грамотность",
    nameKk: "Мат. сауаттылық",
    score: 13,
    max: 15,
    pct: 86,
    bar: "bg-indigo-600",
  },
  {
    nameRu: "Грамотность чтения",
    nameKk: "Оқу сауаттылығы",
    score: 12,
    max: 15,
    pct: 80,
    bar: "bg-sky-500",
  },
  {
    nameRu: "Математика",
    nameKk: "Математика",
    score: 38,
    max: 45,
    pct: 84,
    bar: "bg-violet-600",
  },
  {
    nameRu: "Физика",
    nameKk: "Физика",
    score: 38,
    max: 45,
    pct: 84,
    bar: "bg-amber-500",
  },
];

type Props = {
  userName: string | null;
  subscriptionActive: boolean;
  untilLabel: string | null;
  planName: string | null;
  welcome: boolean;
  lang: "ru" | "kk";
};

export default function DashboardView({
  userName,
  subscriptionActive,
  untilLabel,
  planName,
  welcome,
  lang,
}: Props) {
  const [missions, setMissions] = useState(initialMissions);
  const completedCount = missions.filter((mission) => mission.done).length;
  const kk = lang === "kk";
  const firstName = userName?.trim().split(/\s+/)[0] || null;

  function toggleMission(id: string) {
    setMissions((previous) =>
      previous.map((mission) =>
        mission.id === id ? { ...mission, done: !mission.done } : mission,
      ),
    );
  }

  const subscription = {
    active: subscriptionActive,
    label: untilLabel
      ? kk
        ? `Жазылым ${untilLabel} дейін`
        : `Подписка до ${untilLabel}`
      : kk
        ? "Жазылым қосылмаған"
        : "Подписка не активна",
  };

  return (
    <PlatformShell
      titleRu={welcome ? "Подготовка открыта" : "Подготовка к ЕНТ"}
      titleKk={welcome ? "Дайындық ашылды" : "ҰБТ-ға дайындық"}
      subtitleRu={untilLabel ? `Подписка активна до ${untilLabel}` : "План подготовки на сегодня"}
      subtitleKk={untilLabel ? `Жазылым ${untilLabel} дейін белсенді` : "Бүгінгі дайындық жоспары"}
      userName={userName ?? undefined}
      subscription={subscription}
      initialLang={lang}
    >
      {welcome && (
        <section className="mb-6 overflow-hidden rounded-3xl border border-emerald-200 bg-linear-to-br from-emerald-50 via-white to-indigo-50 p-6 shadow-[0_18px_50px_-38px_#059669] sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-emerald-600 text-white shadow-sm">
              <PartyPopper size={24} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-extrabold tracking-[0.16em] text-emerald-700 uppercase">
                {kk ? "Төлем сәтті өтті" : "Оплата прошла успешно"}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                {kk ? "Дайындық ашылды" : "Подготовка открыта"}
                {planName ? ` — ${planName}` : ""}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                {kk
                  ? `Жазылым${untilLabel ? ` ${untilLabel} дейін` : ""} белсенді. Бүгінгі жоспар дайын — бірінші тапсырмадан баста.`
                  : `Подписка${untilLabel ? ` активна до ${untilLabel}` : " активна"}. Мы уже собрали план на сегодня — начни с первой задачи.`}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href="#today"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
                >
                  {kk ? "Дайындықты бастау" : "Начать подготовку"}
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
                <Link
                  href="/variants"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-indigo-200"
                >
                  <ClipboardList size={16} aria-hidden="true" />
                  {kk ? "Барлық нұсқалар" : "Все варианты"}
                </Link>
              </div>
            </div>
            <BadgeCheck
              className="hidden shrink-0 text-emerald-600 sm:block"
              size={30}
              aria-hidden="true"
            />
          </div>
        </section>
      )}

      {!subscriptionActive && !welcome && (
        <section className="mb-6 flex flex-col gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="text-sm font-bold text-amber-950">
              {kk ? "Дайындық демо-режимде" : "Подготовка доступна в демо-режиме"}
            </p>
            <p className="mt-1 text-sm leading-6 text-amber-800">
              {kk
                ? "Барлық нұсқалар мен ЖИ талдауын ашу үшін жазылымды рәсімдеңіз."
                : "Оформи подписку, чтобы открыть все варианты ЕНТ и ИИ-разбор ошибок."}
            </p>
          </div>
          <Link
            href={`/checkout?plan=base&lang=${lang}`}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
          >
            {kk ? "Жазылымды рәсімдеу" : "Оформить подписку"}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>
      )}

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-[0_16px_45px_-30px_rgba(79,70,229,0.35)] sm:p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm font-semibold text-slate-500">
                {kk ? "ҰБТ болжамды балы" : "Прогноз балла ЕНТ"}
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                <Trophy size={13} />
                {kk ? "Мақсат: 130+" : "Цель: 130+"}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
                118
              </span>
              <span className="text-xl font-bold text-slate-400">/ 140</span>
            </div>
            <div className="mt-4 max-w-xl">
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-linear-to-r from-indigo-600 to-emerald-500 transition-all"
                  style={{ width: "84%" }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-xs font-semibold text-slate-400">
                <span>0</span>
                <span>35</span>
                <span>70</span>
                <span>105</span>
                <span className="text-emerald-600">{kk ? "130 (Грант)" : "130 (Грант)"}</span>
                <span>140</span>
              </div>
            </div>
            <p className="mt-3 text-sm font-medium text-slate-600">
              {kk
                ? "Мақсатты грантқа шамамен 12 балл қалды. Кесте бойынша алда келесіз!"
                : "До целевого гранта осталось ~12 баллов. Вы опережаете график!"}
            </p>
          </div>
          <div className="shrink-0">
            <Link
              href="/practice"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 sm:w-auto"
            >
              {kk ? "Бүгінгі жоспарды жалғастыру" : "Продолжить план на сегодня"}
              <ArrowRight size={17} />
            </Link>
            <p className="mt-2 text-center text-xs font-medium text-slate-500 lg:text-right">
              {kk
                ? "Келесі қадам: Логарифмдік теңдеулер"
                : "Следующий шаг: Логарифмические уравнения"}
            </p>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section
          id="today"
          className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                {kk ? "Бүгінгі жоспар" : "План на сегодня"}
              </h2>
              <p className="text-xs font-semibold text-slate-500">
                {completedCount}{" "}
                {kk ? `/ ${missions.length} орындалды` : `из ${missions.length} выполнено`}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
              <Sparkles size={14} /> ~45 {kk ? "мин" : "мин"}
            </span>
          </div>
          <div className="mt-4 space-y-3">
            {missions.map((mission) => (
              <div
                key={mission.id}
                className={`flex items-start gap-3 rounded-2xl border p-4 transition ${mission.done ? "border-emerald-200 bg-emerald-50/40" : "border-slate-200 bg-white hover:border-indigo-200"}`}
              >
                <button
                  type="button"
                  onClick={() => toggleMission(mission.id)}
                  aria-label={kk ? mission.titleKk : mission.titleRu}
                  className={`mt-0.5 grid size-6 shrink-0 cursor-pointer place-items-center rounded-lg border transition ${mission.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 bg-white hover:border-indigo-500"}`}
                >
                  {mission.done && <Check size={14} strokeWidth={3} />}
                </button>
                <div className="min-w-0 flex-1">
                  <Link
                    href={mission.href}
                    className={`block text-sm font-bold hover:text-indigo-700 ${mission.done ? "text-slate-500 line-through" : "text-slate-900"}`}
                  >
                    {kk ? mission.titleKk : mission.titleRu}
                  </Link>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                    <span className={`rounded-md px-2 py-0.5 ${mission.tagColor}`}>
                      {kk ? mission.tagKk : mission.tagRu}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock3 size={12} /> {kk ? mission.durationKk : mission.durationRu}
                    </span>
                    <span className="text-emerald-600">{mission.xp}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                {kk ? "5 пән бойынша үлгерім" : "Прогресс по 5 предметам"}
              </h2>
              <p className="text-xs font-semibold text-slate-500">
                {kk ? "Соңғы сынақтарға негізделген" : "На основе последних пробных тестов"}
              </p>
            </div>
            <Link href="/analytics" className="text-xs font-bold text-indigo-600 hover:underline">
              {kk ? "Толық талдау →" : "Детальная аналитика →"}
            </Link>
          </div>
          <div className="mt-5 space-y-4">
            {subjects.map((subject) => (
              <div key={subject.nameRu}>
                <div className="flex items-center justify-between text-sm font-bold">
                  <span className="text-slate-800">
                    {kk ? subject.nameKk : subject.nameRu}
                  </span>
                  <span className="text-slate-900">
                    {subject.score}/{subject.max}{" "}
                    <span className="ml-1 text-xs font-semibold text-slate-400">
                      ({subject.pct}%)
                    </span>
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${subject.bar}`}
                    style={{ width: `${subject.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          {
            href: "/variants",
            icon: ClipboardList,
            title: kk ? "Нұсқалар" : "Варианты ЕНТ",
            text: kk ? "Толық сынақ тапсыру" : "Пройти полный пробник",
          },
          {
            href: "/practice",
            icon: Sparkles,
            title: kk ? "Жаттықтырғыш" : "Тренажёр",
            text: kk ? "Қателермен жұмыс" : "Разобрать ошибки",
          },
          {
            href: "/analytics",
            icon: BarChart3,
            title: kk ? "Талдау" : "Аналитика",
            text: kk ? "Грантқа дейінгі болжам" : "Шансы на грант",
          },
        ].map(({ href, icon: Icon, title, text }) => (
          <Link
            key={href}
            href={href}
            className="group rounded-2xl border border-slate-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
              <Icon size={18} />
            </span>
            <p className="mt-3 flex items-center gap-1.5 text-sm font-bold text-slate-900 group-hover:text-indigo-700">
              {title}
              <ArrowRight size={14} />
            </p>
            <p className="mt-0.5 text-xs text-slate-500">{text}</p>
          </Link>
        ))}
      </section>

      <p className="mt-6 flex items-center gap-1.5 text-xs text-slate-400">
        <BookOpen size={13} aria-hidden="true" />
        {kk
          ? `${firstName ? `${firstName}, ` : ""}жоспар күн сайын жаңарып отырады.`
          : `${firstName ? `${firstName}, ` : ""}план обновляется каждый день.`}
      </p>
    </PlatformShell>
  );
}
