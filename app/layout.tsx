import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Qadam — подготовка к ЕНТ",
  description: "Бесплатный пробный ЕНТ на русском и казахском языках.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full">
        <a href="#main" className="sr-only z-50 rounded-lg bg-white px-4 py-3 font-semibold text-indigo-700 shadow-lg focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
