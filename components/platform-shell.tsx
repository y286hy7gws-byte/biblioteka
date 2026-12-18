"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LANG_COOKIE, type Language } from "@/lib/i18n";
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Flame,
  GraduationCap,
  Home,
  Menu,
  Sparkles,
  User,
  X,
  CalendarDays,
} from "lucide-react";

const PlatformLanguageContext = createContext<Language>("ru");

function persistLanguage(next: Language) {
  document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.lang = next;
}

export function usePlatformLanguage(): Language {
  return useContext(PlatformLanguageContext);
}

type NavItem = {
  href: string;
  labelRu: string;
  labelKk: string;
  icon: typeof Home;
};

const navItems: NavItem[] = [
  { href: "/dashboard", labelRu: "Главная", labelKk: "Басты бет", icon: Home },
  { href: "/variants", labelRu: "Варианты ЕНТ", labelKk: "ҰБТ нұсқалары", icon: ClipboardList },
  { href: "/practice", labelRu: "Тренажёр и ошибки", labelKk: "Жаттықтырғыш", icon: Sparkles },
  {
    href: "/analytics",
    labelRu: "Аналитика и грант",
    labelKk: "Талдау және грант",
    icon: BarChart3,
  },
  { href: "/notes", labelRu: "Конспекты", labelKk: "Конспектілер", icon: BookOpen },
  {
    href: "/app",
    labelRu: "Учебный кабинет",
    labelKk: "Оқу кабинеті",
    icon: GraduationCap,
  },
  { href: "/account", labelRu: "Аккаунт", labelKk: "Жеке кабинет", icon: User },
];

export default function PlatformShell({
  children,
  titleRu,
  titleKk,
  subtitleRu,
  subtitleKk,
  userName,
  userMetaRu = "11 класс • Физ-Мат",
  userMetaKk = "11 сынып • Физ-Мат",
  subscription,
  initialLang = "ru",
}: {
  children: ReactNode;
  titleRu: string;
  titleKk: string;
  subtitleRu?: string;
  subtitleKk?: string;
  userName?: string;
  userMetaRu?: string;
  userMetaKk?: string;
  subscription?: { active: boolean; label?: string };
  initialLang?: "ru" | "kk";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [lang, setLang] = useState<Language>(initialLang);
  const [mobileOpen, setMobileOpen] = useState(false);
  const kk = lang === "kk";

  useEffect(() => {
    // Keep the client provider in sync when the server resolves a new language.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLang(initialLang);
  }, [initialLang]);

  useEffect(() => {
    if (!mobileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileOpen]);

  function changeLanguage(next: Language) {
    if (next === lang) return;
    setLang(next);
    persistLanguage(next);
    const url = new URL(window.location.href);
    url.searchParams.set("lang", next);
    router.replace(`${url.pathname}${url.search}${url.hash}`);
    router.refresh();
  }
  const displayName = userName?.trim() || "Амир С.";
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "Q";

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between px-2 py-1">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-xl font-bold tracking-tight text-slate-900"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-indigo-600 text-white">
              <GraduationCap size={20} />
            </span>
            <span>
              Qadam<span className="text-indigo-600">.</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label={kk ? "Мәзірді жабу" : "Закрыть меню"}
            className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {subscription?.active === false ? (
          <Link
            href={`/checkout?plan=base&lang=${kk ? "kk" : "ru"}`}
            onClick={() => setMobileOpen(false)}
            className="mt-4 inline-flex w-full items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          >
            <Sparkles size={15} className="shrink-0" />
            <span>{kk ? "Жазылым қосылмаған" : "Подписка не активна"}</span>
          </Link>
        ) : (
          <div className="mt-4 inline-flex w-full items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
            <CheckCircle2 size={15} className="shrink-0" />
            <span>
              {subscription?.label ?? (kk ? "PRO жазылым белсенді" : "PRO подписка активна")}
            </span>
          </div>
        )}

        <nav aria-label="Platform navigation" className="mt-5 space-y-1">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${active ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/20" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}
              >
                <Icon size={18} className="shrink-0" />
                <span>{kk ? item.labelKk : item.labelRu}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">{displayName}</p>
            <p className="truncate text-xs text-slate-500">{kk ? userMetaKk : userMetaRu}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div
      lang={lang}
      className="min-h-screen bg-[#f8fafc] text-slate-900 lg:grid lg:grid-cols-[256px_1fr]"
    >
      <aside className="hidden border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {mobileOpen && (
        <div
          id="platform-mobile-menu"
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex lg:hidden"
        >
          <div className="fixed inset-0 bg-slate-950/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-8">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label={kk ? "Мәзірді ашу" : "Открыть меню"}
                aria-expanded={mobileOpen}
                aria-controls="platform-mobile-menu"
                className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:hidden"
              >
                <Menu size={20} />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-base leading-tight font-extrabold tracking-tight text-slate-900 sm:text-xl">
                  {kk ? titleKk : titleRu}
                </h1>
                {(subtitleRu || subtitleKk) && (
                  <p className="hidden truncate text-xs font-medium text-slate-500 sm:block sm:text-sm">
                    {kk ? subtitleKk : subtitleRu}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <span className="hidden items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 sm:inline-flex">
                <Flame size={15} />
                {kk ? "12 күн қатарынан" : "12 дней подряд"}
              </span>
              <span className="hidden items-center gap-1.5 rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 md:inline-flex">
                <CalendarDays size={15} />
                {kk ? "ҰБТ-ға: 64 күн" : "До ЕНТ: 64 дня"}
              </span>
              <div
                role="group"
                aria-label={kk ? "Интерфейс тілі" : "Язык интерфейса"}
                className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-bold"
              >
                {(["kk", "ru"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={lang === value}
                    onClick={() => changeLanguage(value)}
                    className={`min-h-9 min-w-9 cursor-pointer rounded-lg px-2 py-1 transition sm:px-2.5 ${lang === value ? "bg-white text-indigo-700 shadow-sm" : "text-slate-600 hover:text-indigo-700"}`}
                  >
                    {value === "kk" ? "ҚАЗ" : "РУС"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <PlatformLanguageContext.Provider value={lang}>
            {children}
          </PlatformLanguageContext.Provider>
        </main>
      </div>
    </div>
  );
}
