import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  GraduationCap,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import LanguageSwitcher from "@/components/language-switcher";
import { currentUser, hasSubscription } from "@/lib/account";
import { demoPaymentsEnabled, demoSubscriptionUntil } from "@/lib/demo-subscription";
import { formatUntil } from "@/lib/format-date";
import { resolveLanguage } from "@/lib/i18n-server";
import { formatPrice, parsePlan, planIds, plans } from "@/lib/plans";
import CheckoutForm from "./checkout-form";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  return {
    title: lang === "kk" ? "Жазылымды рәсімдеу · Qadam" : "Оформление подписки · Qadam",
    robots: { index: false, follow: false },
  };
}

const copy = {
  ru: {
    back: "На главную",
    secure: "Безопасная оплата",
    title: "Оформление подписки",
    lead: "Выбери тариф — после оплаты сразу откроется страница подготовки.",
    popular: "Популярный",
    afterTitle: "После оплаты",
    steps: [
      ["Подписка активируется сразу", "Оплата подтверждается без ожидания и звонков."],
      ["Откроется страница подготовки", "С планом на сегодня и доступом ко всем вариантам ЕНТ."],
      ["Прогресс сохранится", "Результаты тестов и ИИ-разборы останутся в аккаунте."],
    ],
    payTitle: "К оплате",
    total: "Итого",
    signInTitle: "Войдите, чтобы оплатить",
    signInText:
      "Подписка привязывается к аккаунту, чтобы сохранять прогресс, результаты и разборы.",
    signIn: "Войти или зарегистрироваться",
    signInNote: "Это займёт меньше минуты.",
    accountFailed: "Не удалось проверить аккаунт. Войдите ещё раз.",
    activeTitle: "Подписка активна",
    activeUntil: "Действует до",
    toPrep: "Перейти к подготовке",
    activeNote: "Все материалы и разборы уже доступны.",
  },
  kk: {
    back: "Басты бетке",
    secure: "Қауіпсіз төлем",
    title: "Жазылымды рәсімдеу",
    lead: "Тарифті таңда — төлемнен кейін дайындық беті бірден ашылады.",
    popular: "Танымал",
    afterTitle: "Төлемнен кейін",
    steps: [
      ["Жазылым бірден іске қосылады", "Төлем күтусіз және қоңыраусыз расталады."],
      ["Дайындық беті ашылады", "Бүгінгі жоспармен және барлық ҰБТ нұсқаларына қолжетімділікпен."],
      ["Үлгерім сақталады", "Тест нәтижелері мен ЖИ талдаулары аккаунтта қалады."],
    ],
    payTitle: "Төлемге",
    total: "Жиыны",
    signInTitle: "Төлеу үшін кіріңіз",
    signInText:
      "Жазылым прогресті, нәтижелерді және талдауларды сақтау үшін аккаунтқа байланысады.",
    signIn: "Кіру немесе тіркелу",
    signInNote: "Бір минуттан аз уақыт алады.",
    accountFailed: "Аккаунтты тексеру мүмкін болмады. Қайта кіріңіз.",
    activeTitle: "Жазылым белсенді",
    activeUntil: "Мерзімі",
    toPrep: "Дайындыққа өту",
    activeNote: "Барлық материалдар мен талдаулар қолжетімді.",
  },
};

async function Content({ searchParams }: Props) {
  await connection();
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  const planId = parsePlan(query.plan) ?? "base";
  const plan = plans[planId];
  const t = copy[lang];
  const kk = lang === "kk";

  let user = null;
  let loadFailed = false;
  try {
    user = await currentUser();
  } catch (error) {
    console.error("Failed to load account for checkout", error);
    loadFailed = true;
  }

  const demo = demoPaymentsEnabled();
  const demoUntil = demo ? await demoSubscriptionUntil() : null;
  const active = hasSubscription(user) || demoUntil !== null;
  const until = user?.subscriptionUntil ? new Date(user.subscriptionUntil) : demoUntil;
  const untilLabel = until ? formatUntil(until, lang) : null;
  const checkoutPath = `/checkout?plan=${planId}&lang=${lang}`;
  const returnTo = encodeURIComponent(checkoutPath);
  const planName = kk ? plan.nameKk : plan.nameRu;
  const description = kk ? plan.descriptionKk : plan.descriptionRu;
  const features = kk ? plan.featuresKk : plan.featuresRu;
  const duration = kk ? plan.durationKk : plan.durationRu;
  const period = kk ? plan.periodKk : plan.periodRu;

  return (
    <main id="main" lang={lang} className="min-h-screen bg-[#f8fafc]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-[70px] max-w-5xl items-center justify-between gap-3 px-4 sm:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-xl font-bold tracking-tight"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-indigo-600 text-white">
              <GraduationCap size={22} />
            </span>
            Qadam<span className="-ml-2 text-indigo-600">.</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 text-xs font-semibold text-slate-500 sm:flex">
              <ShieldCheck size={16} className="text-emerald-600" aria-hidden="true" />
              {t.secure}
            </span>
            <LanguageSwitcher lang={lang} size="sm" />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:py-12">
        <section>
          <Link
            href={`/?lang=${lang}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:underline"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            {t.back}
          </Link>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">{t.title}</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">{t.lead}</p>

          <nav
            aria-label={kk ? "Тарифтер" : "Тарифы"}
            className="mt-6 grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5"
          >
            {planIds.map((id) => {
              const selected = id === planId;
              return (
                <Link
                  key={id}
                  href={`/checkout?plan=${id}&lang=${lang}`}
                  aria-current={selected ? "page" : undefined}
                  className={`rounded-xl px-3 py-3 text-center transition ${selected ? "bg-indigo-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-50 hover:text-indigo-700"}`}
                >
                  <span className="block text-sm font-bold">
                    {kk ? plans[id].nameKk : plans[id].nameRu}
                  </span>
                  <span
                    className={`mt-0.5 block text-xs font-semibold ${selected ? "text-indigo-100" : "text-slate-500"}`}
                  >
                    {formatPrice(plans[id].price)}
                  </span>
                </Link>
              );
            })}
          </nav>

          <article className="mt-4 overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-[0_22px_60px_-45px_#4338ca]">
            <div className="border-b border-slate-100 bg-linear-to-br from-white to-indigo-50/60 p-6 sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-extrabold tracking-tight">{planName}</h2>
                {plan.popular && (
                  <span className="rounded-full bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white">
                    {t.popular}
                  </span>
                )}
              </div>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">{description}</p>
              <p className="mt-4 flex flex-wrap items-baseline gap-2">
                <span className="text-4xl font-extrabold tracking-tight text-slate-950">
                  {formatPrice(plan.price)}
                </span>
                <span className="text-sm font-semibold text-slate-500">{period}</span>
              </p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                <CalendarDays size={14} aria-hidden="true" />
                {duration}
              </p>
            </div>
            <ul className="grid gap-3 p-6 sm:grid-cols-2 sm:p-7">
              {features.map((feature) => (
                <li key={feature} className="flex gap-2 text-sm text-slate-700">
                  <Check
                    size={17}
                    className="mt-0.5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  {feature}
                </li>
              ))}
            </ul>
          </article>

          <section className="mt-4 rounded-3xl border border-slate-200 bg-white p-6 sm:p-7">
            <h2 className="text-lg font-extrabold tracking-tight">{t.afterTitle}</h2>
            <ol className="mt-4 grid gap-4">
              {t.steps.map(([title, text], index) => (
                <li key={title} className="flex gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-extrabold text-indigo-700">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{title}</p>
                    <p className="mt-0.5 text-xs leading-5 text-slate-600">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </section>

        <aside className="lg:sticky lg:top-6">
          {active && untilLabel ? (
            <section className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-[0_22px_60px_-45px_#059669]">
              <span className="grid size-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
                <BadgeCheck size={26} aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-extrabold tracking-tight">{t.activeTitle}</h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {t.activeUntil} <span className="font-bold text-slate-900">{untilLabel}</span>
              </p>
              <Link
                href={`/dashboard?lang=${lang}`}
                className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700"
              >
                {t.toPrep}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <p className="mt-3 text-center text-xs text-slate-500">{t.activeNote}</p>
            </section>
          ) : user || demo ? (
            <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-[0_22px_60px_-38px_#4338ca]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold tracking-tight">{t.payTitle}</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                  <ShieldCheck size={12} aria-hidden="true" />
                  {t.secure}
                </span>
              </div>
              <div className="mt-4 rounded-2xl bg-slate-50 p-4">
                <div className="flex items-start justify-between gap-3 text-sm">
                  <span className="font-semibold text-slate-600">{planName}</span>
                  <span className="shrink-0 font-bold text-slate-900">
                    {formatPrice(plan.price)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{duration}</p>
                <div className="mt-3 flex items-end justify-between border-t border-slate-200 pt-3">
                  <span className="text-sm font-bold text-slate-900">{t.total}</span>
                  <span className="text-2xl font-extrabold tracking-tight text-indigo-700">
                    {formatPrice(plan.price)}
                  </span>
                </div>
              </div>
              <CheckoutForm
                planId={planId}
                lang={lang}
                email={user?.email}
                mode={user ? "live" : "demo"}
                referralCode={typeof query.ref === "string" ? query.ref : ""}
              />
            </section>
          ) : (
            <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-[0_22px_60px_-38px_#4338ca]">
              <span className="grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
                <LockKeyhole size={24} aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-extrabold tracking-tight">{t.signInTitle}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{t.signInText}</p>
              <Link
                href={`/account?returnTo=${returnTo}&lang=${lang}`}
                className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700"
              >
                {t.signIn}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              {loadFailed && (
                <p className="mt-3 text-xs font-medium text-amber-700">{t.accountFailed}</p>
              )}
              <p className="mt-4 text-center text-xs text-slate-500">{t.signInNote}</p>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}

export default function CheckoutPage(props: Props) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto mt-16 h-48 max-w-xl animate-pulse rounded-2xl bg-indigo-50" />
      }
    >
      <Content {...props} />
    </Suspense>
  );
}

export const instant = false;
