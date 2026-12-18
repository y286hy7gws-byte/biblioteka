import type { Metadata } from "next";
import { resolveLanguage } from "@/lib/i18n-server";
import HomeView from "./home-view";

export const instant = false;

type Props = {
  searchParams: Promise<{ lang?: string | string[] }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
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

export default async function Home({ searchParams }: Props) {
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  return <HomeView initialLang={lang} />;
}
