"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LANG_COOKIE, type Language } from "@/lib/i18n";

function persistLanguage(next: Language) {
  document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.lang = next;
}

export default function LanguageSwitcher({
  lang,
  className = "",
  size = "md",
}: {
  lang: Language;
  className?: string;
  size?: "sm" | "md";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function change(next: Language) {
    if (next === lang) return;
    persistLanguage(next);
    const url = new URL(window.location.href);
    url.searchParams.set("lang", next);
    startTransition(() => {
      router.replace(`${url.pathname}${url.search}${url.hash}`);
      router.refresh();
    });
  }

  const buttonClass =
    size === "sm" ? "min-h-8 min-w-9 rounded-lg px-2 py-1" : "min-h-9 min-w-11 rounded-lg px-2.5 py-1.5";

  return (
    <div
      role="group"
      aria-label={lang === "kk" ? "Интерфейс тілі" : "Язык интерфейса"}
      className={`flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-bold ${className}`}
    >
      {(["kk", "ru"] as const).map((value) => (
        <button
          key={value}
          type="button"
          lang={value}
          aria-pressed={lang === value}
          disabled={pending}
          onClick={() => change(value)}
          className={`${buttonClass} cursor-pointer disabled:opacity-60 ${lang === value ? "bg-white text-indigo-700 shadow-sm" : "text-slate-600 hover:text-indigo-700"}`}
        >
          {value === "kk" ? "ҚАЗ" : "РУС"}
        </button>
      ))}
    </div>
  );
}
