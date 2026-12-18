import type { Language } from "./i18n";

export type PracticeOption = { id: string; text: string };

export type PracticeQuestion = {
  id: string;
  subjectId: string;
  subjectName: string;
  topic: string;
  type: "SINGLE" | "MULTIPLE";
  text: string;
  options: PracticeOption[];
  correct: string[];
  explanation: string | null;
};

export type PracticeSubject = {
  id: string;
  code: string;
  nameRu: string;
  nameKk: string;
  available: boolean;
  count: number;
};

export type PracticeMistake = PracticeQuestion & { wrongAt: string };

export type RawQuestion = {
  id: string;
  topic: string;
  type?: string | null;
  textRu?: string | null;
  textKk?: string | null;
  optionsRu?: unknown;
  optionsKk?: unknown;
  correctOptionIds?: unknown;
  explanationRu?: string | null;
  explanationKk?: string | null;
};

export function parsePracticeOptions(value: unknown): PracticeOption[] {
  if (!Array.isArray(value)) return [];
  const options: PracticeOption[] = [];
  for (const item of value) {
    if (
      typeof item === "object" &&
      item !== null &&
      !Array.isArray(item) &&
      typeof (item as { id?: unknown }).id === "string" &&
      typeof (item as { text?: unknown }).text === "string"
    ) {
      options.push({
        id: (item as { id: string }).id,
        text: (item as { text: string }).text,
      });
    }
  }
  return options;
}

export function parsePracticeCorrect(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

export function toPracticeQuestion(
  raw: RawQuestion,
  subjectId: string,
  subjectName: string,
  lang: Language = "ru",
): PracticeQuestion {
  const optionsRu = parsePracticeOptions(raw.optionsRu);
  const optionsKk = parsePracticeOptions(raw.optionsKk);
  const options =
    lang === "kk"
      ? optionsKk.length
        ? optionsKk
        : optionsRu
      : optionsRu.length
        ? optionsRu
        : optionsKk;
  const correct = parsePracticeCorrect(raw.correctOptionIds);
  const text =
    lang === "kk"
      ? raw.textKk?.trim() || raw.textRu?.trim() || ""
      : raw.textRu?.trim() || raw.textKk?.trim() || "";
  const explanation =
    lang === "kk"
      ? raw.explanationKk?.trim() || raw.explanationRu?.trim() || null
      : raw.explanationRu?.trim() || raw.explanationKk?.trim() || null;
  return {
    id: raw.id,
    subjectId,
    subjectName,
    topic: raw.topic,
    type: raw.type === "MULTIPLE" ? "MULTIPLE" : "SINGLE",
    text,
    options,
    correct,
    explanation,
  };
}
