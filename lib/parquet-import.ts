import { createHash } from "node:crypto";

export type ParquetSubject = {
  code: string;
  nameRu: string;
  nameKk: string;
  isMandatory: boolean;
};

export const parquetSubjectMap: Record<string, ParquetSubject> = {
  biology: { code: "biology", nameRu: "Биология", nameKk: "Биология", isMandatory: false },
  english: {
    code: "english",
    nameRu: "Английский язык",
    nameKk: "Ағылшын тілі",
    isMandatory: false,
  },
  geography: { code: "geography", nameRu: "География", nameKk: "География", isMandatory: false },
  "history-of-Kazakhstan": {
    code: "history_kz",
    nameRu: "История Казахстана",
    nameKk: "Қазақстан тарихы",
    isMandatory: true,
  },
  "human-society-right": {
    code: "law",
    nameRu: "Основы права",
    nameKk: "Құқық негіздері",
    isMandatory: false,
  },
  // The source file combines Kazakh language and literature questions under "kazakh".
  // Keeping a distinct subject title avoids silently attributing literature items to grammar.
  kazakh: {
    code: "kazakh",
    nameRu: "Казахский язык и литература",
    nameKk: "Қазақ тілі және әдебиеті",
    isMandatory: false,
  },
  "world-history": {
    code: "world_history",
    nameRu: "Всемирная история",
    nameKk: "Дүниежүзі тарихы",
    isMandatory: false,
  },
};

export const parquetSubjectByCode: Record<string, ParquetSubject> = Object.fromEntries(
  Object.values(parquetSubjectMap).map((subject) => [subject.code, subject]),
);

export const parquetOptionColumns = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;
const optionIds = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

export const parquetBankVariantId = "parquet-bank";
export const parquetExamVariantId = "parquet-ent";
export const parquetTopic = "Жалпы сұрақтар · Общие вопросы";
export const parquetExamTopic = "Сынақ нұсқасы · Пробный вариант";
export const parquetSourceName =
  "Датасет kz-transformers/kazakh-unified-national-testing-mc (Apache-2.0)";

export type ParquetRow = Record<string, unknown>;

export type ParquetOption = { id: string; text: string };

export type NormalizedParquetQuestion = {
  subjectCode: string;
  text: string;
  options: ParquetOption[];
  correctOptionIds: string[];
  answerText: string;
  contentHash: string;
};

const placeholders = new Set(["", "none", "null", "undefined", "<missing>", "nan"]);

function cleanText(value: unknown) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .trim();
}

function isPlaceholder(value: string) {
  return placeholders.has(value.toLowerCase());
}

function signatureText(value: string) {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

export function normalizeParquetRow(row: ParquetRow): NormalizedParquetQuestion | null {
  const subject = parquetSubjectMap[cleanText(row.subject)];
  if (!subject) return null;

  const text = cleanText(row.question);
  if (!text) return null;

  const options: (ParquetOption & { column: string })[] = [];
  for (const [index, column] of parquetOptionColumns.entries()) {
    const optionText = cleanText(row[column]);
    if (!optionText || isPlaceholder(optionText)) continue;
    options.push({ id: optionIds[index], text: optionText, column });
  }
  if (options.length < 2 || options.length > 8) return null;

  const answerLetter = cleanText(row.correct_answer).toUpperCase();
  const correct = options.find((option) => option.column === answerLetter);
  if (!correct) return null;

  const optionsWithoutColumn = options.map(({ id, text: optionText }) => ({
    id,
    text: optionText,
  }));
  // Source rows sometimes repeat the same task with shuffled options. Hashing the question,
  // unordered option set and correct text collapses those duplicates into one bank item.
  const signature = JSON.stringify([
    subject.code,
    signatureText(text),
    optionsWithoutColumn.map((option) => signatureText(option.text)).sort(),
    signatureText(correct.text),
  ]);
  const contentHash = createHash("sha256").update(signature).digest("hex");

  return {
    subjectCode: subject.code,
    text,
    options: optionsWithoutColumn,
    correctOptionIds: [correct.id],
    answerText: correct.text,
    contentHash,
  };
}

export function parquetSourceAttribution(fileName: string) {
  return `${parquetSourceName}; data/${fileName}`;
}
