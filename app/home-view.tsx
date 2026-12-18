"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  Check,
  ChevronDown,
  ClipboardList,
  Clock3,
  GraduationCap,
  Languages,
  Send,
  Sparkles,
} from "lucide-react";
import { profileSubjects, type Language } from "@/lib/test";

const copy = {
  ru: {
    advantages: "Преимущества",
    pricing: "Тарифы",
    interface: "Язык интерфейса",
    platform: "Платформа",
    studyCabinet: "Учебный кабинет",
    variants: "Варианты",
    account: "Жеке кабинет",
    badge: "Подготовка к ЕНТ",
    headline: "Готовься к ЕНТ",
    accent: "уверенно.",
    description:
      "Попробуй свои силы на бесплатном тесте. Выбирай профильные предметы, решай задания и сразу получай результат.",
    statSubjects: "5 предметов",
    statTime: "Без ограничения",
    statAccess: "Без регистрации",
    nav: "Навигация по сайту",
    cardTitle: "Бесплатный пробник",
    cardText: "Настрой тест и начни, когда будешь готов.",
    examLanguage: "Язык сдачи",
    first: "Первый профильный предмет",
    second: "Второй профильный предмет",
    start: "Начать бесплатный пробник",
    advantagesTitle: "Всё для подготовки к ЕНТ",
    soon: "Скоро",
    features: [
      [
        "Формат НЦТ",
        "Три обязательных и два профильных предмета. Контекстные задания и вопросы с несколькими ответами.",
      ],
      ["ИИ-разбор ошибок", "Разбирай логику ответов и находи темы, которые нужно повторить."],
      ["Тренажёр в Telegram", "Скоро будет: решай короткие задания с телефона в удобное время."],
    ],
    pricingTitle: "Выбери свой темп",
    month: "/ мес",
    fullCourse: "за курс",
    choose: "Оформить",
    popular: "Популярный",
    plans: [
      ["Бесплатный старт", "0 ₸", "Демо-вариант без регистрации", "Результат и объяснения ответов"],
      ["Базовый", "3 990 ₸", "Доступ к тренировочным вариантам", "ИИ-разбор ошибок"],
      [
        "Спринт до гранта",
        "11 990 ₸",
        "Интенсивная подготовка к экзамену",
        "Тренажёр в Telegram — скоро",
      ],
    ],
  },
  kk: {
    advantages: "Артықшылықтар",
    pricing: "Тарифтер",
    interface: "Интерфейс тілі",
    platform: "Платформа",
    studyCabinet: "Оқу кабинеті",
    variants: "Нұсқалар",
    account: "Жеке кабинет",
    badge: "ҰБТ-ға дайындық",
    headline: "ҰБТ-ға сенімді",
    accent: "дайындал.",
    description:
      "Тегін сынақта өз біліміңді тексер. Бейіндік пәндерді таңдап, тапсырмаларды орында да, нәтижені бірден көр.",
    statSubjects: "5 пән",
    statTime: "Уақыт шектеусіз",
    statAccess: "Тіркелусіз",
    nav: "Сайт бойынша навигация",
    cardTitle: "Тегін сынақ",
    cardText: "Тестті баптап, дайын болғанда баста.",
    examLanguage: "Тапсыру тілі",
    first: "Бірінші бейіндік пән",
    second: "Екінші бейіндік пән",
    start: "Тегін сынақты бастау",
    advantagesTitle: "ҰБТ-ға дайындалуға қажеттінің бәрі",
    soon: "Жақында",
    features: [
      [
        "ҰТО форматы",
        "Үш міндетті және екі бейіндік пән. Мәтінге негізделген және бірнеше жауабы бар тапсырмалар.",
      ],
      [
        "Қателерді ЖИ көмегімен талдау",
        "Жауаптардың логикасын түсініп, қай тақырыптарды қайталау керегін анықта.",
      ],
      [
        "Telegram жаттықтырғышы",
        "Жақында: телефоннан қысқа тапсырмаларды өзіңе ыңғайлы уақытта орында.",
      ],
    ],
    pricingTitle: "Өз қарқыныңды таңда",
    month: "/ ай",
    fullCourse: "курс үшін",
    choose: "Таңдау",
    popular: "Танымал",
    plans: [
      ["Тегін бастау", "0 ₸", "Тіркелусіз демо-нұсқа", "Нәтиже және жауаптардың түсіндірмелері"],
      ["Базалық", "3 990 ₸", "Жаттығу нұсқаларына қолжетімділік", "Қателерді ЖИ көмегімен талдау"],
      [
        "Грантқа дейінгі спринт",
        "11 990 ₸",
        "Емтиханға қарқынды дайындық",
        "Telegram жаттықтырғышы — жақында",
      ],
    ],
  },
};

const features = [ClipboardList, Sparkles, Send];
const languageNames = {
  ru: { kk: "Қазақша", ru: "Русский" },
  kk: { kk: "Қазақша", ru: "Орысша" },
} as const;

export default function Home({ initialLang }: { initialLang: Language }) {
  const language = initialLang;
  const [examLanguage, setExamLanguage] = useState<Language>(initialLang);
  const [p1, setP1] = useState<string>("math");
  const [p2, setP2] = useState<string>("physics");
  const t = copy[language];

  return (
    <div lang={language}>
      <header className="relative border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-[70px] max-w-6xl items-center justify-between gap-1.5 px-3 sm:gap-4 sm:px-8">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-2 text-xl font-bold tracking-tight sm:gap-2.5"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-indigo-600 text-white">
              <GraduationCap size={22} />
            </span>
            Qadam<span className="-ml-2 text-indigo-600">.</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-600 lg:flex">
            <Link className="hover:text-indigo-600" href={`/dashboard?lang=${language}`}>
              {t.platform}
            </Link>
            <Link className="hover:text-indigo-600" href={`/app?lang=${language}`}>
              {t.studyCabinet}
            </Link>
            <Link className="hover:text-indigo-600" href={`/variants?lang=${language}`}>
              {t.variants}
            </Link>
            <a className="hover:text-indigo-600" href="#advantages">
              {t.advantages}
            </a>
            <a className="hover:text-indigo-600" href="#pricing">
              {t.pricing}
            </a>
          </nav>
          <Link
            href={`/account?lang=${language}`}
            className="hidden shrink-0 text-sm font-semibold whitespace-nowrap text-indigo-700 hover:underline md:inline-flex"
          >
            {t.account}
          </Link>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:ml-0 sm:gap-2">
            <nav
              role="group"
              aria-label={t.interface}
              className="flex shrink-0 items-center gap-0.5 rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs font-bold sm:gap-1 sm:p-1"
            >
              {(["kk", "ru"] as const).map((value) => (
                <a
                  key={value}
                  href={`/?lang=${value}`}
                  hrefLang={value}
                  lang={value}
                  aria-current={language === value ? "true" : undefined}
                  className={`inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg px-2 py-1.5 sm:min-h-11 sm:min-w-11 sm:px-2.5 ${language === value ? "bg-white text-indigo-700 shadow-sm" : "text-slate-600 hover:text-indigo-700"}`}
                >
                  {value === "kk" ? "ҚАЗ" : "РУС"}
                </a>
              ))}
            </nav>
          </div>
        </div>
        <nav
          aria-label={t.nav}
          className="flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5 border-t border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 lg:hidden"
        >
          <Link
            className="inline-flex min-h-10 shrink-0 items-center rounded-lg px-2.5 whitespace-nowrap hover:bg-slate-50 hover:text-indigo-700"
            href={`/dashboard?lang=${language}`}
          >
            {t.platform}
          </Link>
          <Link
            className="inline-flex min-h-10 shrink-0 items-center rounded-lg px-2.5 whitespace-nowrap hover:bg-slate-50 hover:text-indigo-700"
            href={`/app?lang=${language}`}
          >
            {t.studyCabinet}
          </Link>
          <Link
            className="inline-flex min-h-10 shrink-0 items-center rounded-lg px-2.5 whitespace-nowrap hover:bg-slate-50 hover:text-indigo-700"
            href={`/variants?lang=${language}`}
          >
            {t.variants}
          </Link>
          <a
            className="inline-flex min-h-10 shrink-0 items-center rounded-lg px-2.5 whitespace-nowrap hover:bg-slate-50 hover:text-indigo-700"
            href="#advantages"
          >
            {t.advantages}
          </a>
          <a
            className="inline-flex min-h-10 shrink-0 items-center rounded-lg px-2.5 whitespace-nowrap hover:bg-slate-50 hover:text-indigo-700"
            href="#pricing"
          >
            {t.pricing}
          </a>
          <Link
            className="inline-flex min-h-10 shrink-0 items-center rounded-lg px-2.5 whitespace-nowrap text-indigo-700 hover:bg-indigo-50"
            href={`/account?lang=${language}`}
          >
            {t.account}
          </Link>
        </nav>
      </header>

      <main id="main">
        <section className="relative isolate overflow-hidden border-b border-indigo-100 bg-linear-to-br from-white via-[#f6f7ff] to-[#e9edff]">
          <div
            aria-hidden="true"
            className="hero-grid pointer-events-none absolute inset-0 -z-10"
          />
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:gap-10 sm:px-8 sm:py-16 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:gap-16 lg:py-20">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-indigo-100 px-3.5 py-1.5 text-sm font-semibold text-indigo-700">
                <GraduationCap size={17} />
                {t.badge}
              </p>
              <h1 className="mt-4 text-[clamp(2.5rem,6.4vw,5.25rem)] leading-[0.98] font-extrabold tracking-[-0.05em] sm:mt-5">
                {t.headline}
                <br />
                <span className="text-indigo-600">{t.accent}</span>
              </h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-slate-600 sm:mt-6 sm:text-lg sm:leading-7">
                {t.description}
              </p>
              <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-slate-700 sm:mt-7 sm:gap-x-5 sm:gap-y-3 sm:text-sm">
                <li className="flex items-center gap-1.5">
                  <BookOpen className="text-indigo-600" size={17} />
                  {t.statSubjects}
                </li>
                <li className="flex items-center gap-1.5">
                  <Clock3 className="text-indigo-600" size={17} />
                  {t.statTime}
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="text-emerald-600" size={17} />
                  {t.statAccess}
                </li>
              </ul>
            </div>

            <form
              action="/test/free"
              method="get"
              id="start"
              className="scroll-mt-5 rounded-3xl border border-indigo-100 bg-white p-4 shadow-[0_20px_65px_-38px_#4338ca] sm:p-7"
            >
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                  <AudioLines size={23} />
                </span>
                <div>
                  <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{t.cardTitle}</h2>
                  <p className="mt-0.5 text-sm text-slate-600">{t.cardText}</p>
                </div>
              </div>
              <fieldset className="mt-4 sm:mt-5">
                <legend className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                  <Languages size={15} />
                  {t.examLanguage}
                </legend>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                  {(["kk", "ru"] as const).map((value) => (
                    <label key={value} lang={value} className="cursor-pointer">
                      <input
                        className="peer sr-only"
                        type="radio"
                        name="lang"
                        value={value}
                        checked={examLanguage === value}
                        onChange={() => setExamLanguage(value)}
                      />
                      <span className="block rounded-lg px-2 py-2 text-center text-sm font-semibold text-slate-600 peer-checked:bg-white peer-checked:text-indigo-700 peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-600">
                        {languageNames[language][value]}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="mt-3 grid gap-2.5 sm:mt-4 sm:gap-3">
                {[
                  {
                    name: "p1",
                    label: t.first,
                    selected: p1,
                    other: p2,
                    change: setP1,
                  },
                  {
                    name: "p2",
                    label: t.second,
                    selected: p2,
                    other: p1,
                    change: setP2,
                  },
                ].map(({ name, label, selected, other, change }) => (
                  <label key={name} className="block text-sm font-semibold text-slate-700">
                    {label}
                    <span className="relative mt-1.5 block">
                      <select
                        name={name}
                        value={selected}
                        onChange={(e) => change(e.target.value)}
                        className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 pr-9 text-slate-900 hover:border-indigo-300"
                      >
                        {profileSubjects.map((subject) => (
                          <option
                            key={subject.code}
                            value={subject.code}
                            disabled={subject.code === other}
                          >
                            {subject[language]}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        aria-hidden="true"
                        size={16}
                        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-slate-500"
                      />
                    </span>
                  </label>
                ))}
              </div>
              <button className="mt-4 inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 sm:mt-5 sm:py-3.5">
                {t.start}
                <ArrowRight size={18} aria-hidden="true" />
              </button>
              <Link
                className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-indigo-700 hover:underline"
                href={`/variants?lang=${language}`}
              >
                {t.variants}
              </Link>
            </form>
          </div>
        </section>

        <section
          id="advantages"
          className="mx-auto max-w-6xl scroll-mt-6 px-5 py-12 sm:px-8 lg:py-16"
        >
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.advantagesTitle}</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {t.features.map(([title, description], index) => {
              const Icon = features[index];
              return (
                <article key={title} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div
                    className={`grid size-10 place-items-center rounded-xl ${index === 1 ? "bg-emerald-50 text-emerald-600" : "bg-indigo-50 text-indigo-600"}`}
                  >
                    <Icon size={21} />
                  </div>
                  <h3 className="mt-4 flex flex-wrap items-center gap-2 text-lg font-bold">
                    {title}
                    {index === 2 && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                        {t.soon}
                      </span>
                    )}
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-600">{description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section id="pricing" className="scroll-mt-6 border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 lg:py-16">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.pricingTitle}</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {t.plans.map(([name, price, ...items], index) => (
                <article
                  key={name}
                  className={`relative flex flex-col rounded-2xl border p-5 sm:p-6 ${index === 2 ? "border-indigo-300 bg-indigo-50/60" : "border-slate-200 bg-white"}`}
                >
                  {index === 2 && (
                    <span className="absolute -top-3 right-5 rounded-full bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white">
                      {t.popular}
                    </span>
                  )}
                  <h3 className="text-lg font-bold">{name}</h3>
                  <p className="mt-3 flex flex-wrap items-baseline gap-2">
                    <span className="text-3xl font-extrabold tracking-tight">{price}</span>
                    {index > 0 && (
                      <span className="text-sm text-slate-600">
                        {index === 1 ? t.month : t.fullCourse}
                      </span>
                    )}
                  </p>
                  <ul className="mt-4 grid gap-2 text-sm text-slate-700">
                    {items.map((item) => (
                      <li key={item} className="flex gap-2">
                        <Check size={17} className="shrink-0 text-emerald-600" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  {index === 0 ? (
                    <a
                      href="#start"
                      className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-bold text-indigo-700 hover:underline"
                    >
                      {t.start}
                      <ArrowRight size={15} />
                    </a>
                  ) : (
                    <Link
                      href={`/checkout?plan=${index === 1 ? "base" : "sprint"}&lang=${language}`}
                      className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 pt-2.5 text-sm font-bold text-white hover:bg-indigo-700"
                    >
                      {t.choose}
                      <ArrowRight size={16} />
                    </Link>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
