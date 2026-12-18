import type { Metadata } from "next";
import { resolveLanguage } from "@/lib/i18n-server";
import "./globals.css";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const lang = await resolveLanguage();
  return lang === "kk"
    ? {
        title: "Qadam — ҰБТ-ға дайындық",
        description: "Қазақ және орыс тілдеріндегі тегін ҰБТ сынағы.",
      }
    : {
        title: "Qadam — подготовка к ЕНТ",
        description: "Бесплатный пробный ЕНТ на русском и казахском языках.",
      };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await resolveLanguage();
  return (
    <html lang={lang} className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full">
        <a
          href="#main"
          className="sr-only z-50 rounded-lg bg-white px-4 py-3 font-semibold text-indigo-700 shadow-lg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          {lang === "kk" ? "Негізгі мазмұнға өту" : "Перейти к основному содержанию"}
        </a>
        {children}
      </body>
    </html>
  );
}
