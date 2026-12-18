export const profileSubjects = [
  { code: "math", ru: "Математика", kk: "Математика" },
  { code: "physics", ru: "Физика", kk: "Физика" },
  { code: "informatics", ru: "Информатика", kk: "Информатика" },
  { code: "biology", ru: "Биология", kk: "Биология" },
  { code: "chemistry", ru: "Химия", kk: "Химия" },
  { code: "geography", ru: "География", kk: "География" },
  { code: "world_history", ru: "Всемирная история", kk: "Дүниежүзі тарихы" },
  { code: "english", ru: "Английский язык", kk: "Ағылшын тілі" },
  { code: "law", ru: "Основы права", kk: "Құқық негіздері" },
  { code: "kazakh_language", ru: "Казахский язык", kk: "Қазақ тілі" },
  { code: "kazakh_literature", ru: "Казахская литература", kk: "Қазақ әдебиеті" },
  { code: "russian_language", ru: "Русский язык", kk: "Орыс тілі" },
  { code: "russian_literature", ru: "Русская литература", kk: "Орыс әдебиеті" },
  { code: "german", ru: "Немецкий язык", kk: "Неміс тілі" },
  { code: "french", ru: "Французский язык", kk: "Француз тілі" },
] as const;
export const mandatorySubjects = ["history_kz", "reading", "math_lit"];
export type Language = "ru" | "kk";

export type Selection = { lang: Language; p1: string; p2: string };
export type Option = { id: string; text: string };
export type Answers = Record<string, string[]>;

export type Question = {
  id: string;
  type: "SINGLE" | "MULTIPLE";
  text: string;
  options: Option[];
  context: { text: string | null; imageUrl: string | null } | null;
};

export type TestSubject = { code: string; name: string; questions: Question[] };

export function parseSelection({ lang, p1, p2 }: Record<string, unknown>): Selection | null {
  if (
    (lang !== "ru" && lang !== "kk") ||
    typeof p1 !== "string" ||
    typeof p2 !== "string" ||
    p1 === p2 ||
    !profileSubjects.some(({ code }) => code === p1) ||
    !profileSubjects.some(({ code }) => code === p2)
  )
    return null;

  return { lang, p1, p2 };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function normalizeAnswers(value: unknown, questions: Question[]): Answers | null {
  if (!isRecord(value)) return null;
  const byId = new Map(questions.map((question) => [question.id, question]));
  const answers: Answers = {};

  for (const [id, selected] of Object.entries(value)) {
    const question = byId.get(id);
    if (
      !question ||
      !Array.isArray(selected) ||
      (question.type === "SINGLE" && selected.length > 1) ||
      new Set(selected).size !== selected.length ||
      !selected.every((optionId) => question.options.some((option) => option.id === optionId))
    )
      return null;
    if (selected.length) answers[id] = selected;
  }

  return answers;
}
