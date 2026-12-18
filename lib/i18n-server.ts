import { cookies } from "next/headers";
import { LANG_COOKIE, normalizeLanguage, type Language } from "./i18n";

export async function resolveLanguage(
  queryLang?: string | string[] | null,
): Promise<Language> {
  const fromQuery = Array.isArray(queryLang) ? queryLang[0] : queryLang;
  if (fromQuery === "kk" || fromQuery === "ru") return fromQuery;
  const fromCookie = (await cookies()).get(LANG_COOKIE)?.value;
  return normalizeLanguage(fromCookie);
}
