export type Language = "ru" | "kk";

export const LANG_COOKIE = "qadam_lang";

export function normalizeLanguage(value: unknown): Language {
  return value === "kk" ? "kk" : "ru";
}

export function pickLang<T>(lang: Language, ru: T, kk: T): T {
  return lang === "kk" ? kk : ru;
}

const subjectNames: Record<string, { ru: string; kk: string }> = {
  history_kz: { ru: "История Казахстана", kk: "Қазақстан тарихы" },
  reading: { ru: "Грамотность чтения", kk: "Оқу сауаттылығы" },
  math_lit: { ru: "Математическая грамотность", kk: "Математикалық сауаттылық" },
  math: { ru: "Математика", kk: "Математика" },
  physics: { ru: "Физика", kk: "Физика" },
  informatics: { ru: "Информатика", kk: "Информатика" },
  biology: { ru: "Биология", kk: "Биология" },
  chemistry: { ru: "Химия", kk: "Химия" },
  geography: { ru: "География", kk: "География" },
  world_history: { ru: "Всемирная история", kk: "Дүниежүзі тарихы" },
  english: { ru: "Английский язык", kk: "Ағылшын тілі" },
  law: { ru: "Основы права", kk: "Құқық негіздері" },
  kazakh: { ru: "Казахский язык и литература", kk: "Қазақ тілі және әдебиеті" },
  kazakh_language: { ru: "Казахский язык", kk: "Қазақ тілі" },
  kazakh_literature: { ru: "Казахская литература", kk: "Қазақ әдебиеті" },
  russian_language: { ru: "Русский язык", kk: "Орыс тілі" },
  russian_literature: { ru: "Русская литература", kk: "Орыс әдебиеті" },
  german: { ru: "Немецкий язык", kk: "Неміс тілі" },
  french: { ru: "Французский язык", kk: "Француз тілі" },
};

export function subjectName(code: string, lang: Language): string {
  return subjectNames[code]?.[lang] ?? code;
}

export function localizeTopic(topic: string, lang: Language): string {
  if (lang === "kk" && topic === "Без темы") return "Тақырыпсыз";
  const parts = topic.split(" · ");
  if (parts.length === 2) return lang === "kk" ? parts[0] : parts[1];
  return topic;
}

export function subjectPairName(
  code: string,
  subject1Code: string,
  subject2Code: string,
  lang: Language,
  fallbackRu: string,
): string {
  if (lang === "ru") return fallbackRu;
  if (code === "kazakh_language_literature") return "Қазақ тілі және әдебиеті";
  if (code === "russian_language_literature") return "Орыс тілі және әдебиеті";
  const first = subjectName(subject1Code, "kk");
  const second = subjectName(subject2Code, "kk");
  return `${first} және ${second.charAt(0).toLocaleLowerCase("kk-KZ")}${second.slice(1)}`;
}
