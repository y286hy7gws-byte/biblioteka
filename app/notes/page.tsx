import type { Metadata } from "next";
import { resolveLanguage } from "@/lib/i18n-server";
import NotesView from "./notes-view";

type Props = {
  searchParams: Promise<{ lang?: string | string[] }>;
};

export const instant = false;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  return { title: lang === "kk" ? "Конспектілер · Qadam" : "Конспекты · Qadam" };
}

export default async function NotesPage({ searchParams }: Props) {
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  return <NotesView initialLang={lang} />;
}
