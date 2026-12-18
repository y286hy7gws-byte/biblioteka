import { getDb } from "./db";
import { isRecord, mandatorySubjects, type Option, type Question, type Selection } from "./test";
import { demoVariant, readingGroup, subjects as demoSubjects } from "./demo-bank";

function optionsFromJson(value: unknown): Option[] {
  if (!Array.isArray(value) || !value.length) throw new Error("Question options are missing.");
  return value.map((item: unknown) => {
    if (!isRecord(item) || typeof item.id !== "string" || typeof item.text !== "string") {
      throw new Error("Invalid question option.");
    }
    return { id: item.id, text: item.text };
  });
}

function correctIdsFromJson(value: unknown): string[] {
  if (!Array.isArray(value) || !value.length || !value.every((id) => typeof id === "string")) {
    throw new Error("Invalid answer key.");
  }
  return value;
}

type Test = {
  id: string;
  title: string;
  subjects: {
    code: string;
    name: string;
    questions: { question: Question; correct: string[]; explanation: string | null }[];
  }[];
};

export async function loadTest(
  variantId: string,
  selection: Selection,
  premium = false,
): Promise<Test | null> {
  if (!process.env.DATABASE_URL && process.env.NODE_ENV === "development") {
    if ((variantId !== "free" && variantId !== demoVariant.id) || !demoVariant.isFree) return null;
    const kk = selection.lang === "kk";
    const codes = [...mandatorySubjects, selection.p1, selection.p2];
    const selected = codes.map((code) => {
      const subject = demoSubjects.find((item) => item.code === code);
      if (!subject) return null;
      return {
        code,
        name: kk ? subject.nameKk : subject.nameRu,
        questions: subject.questions.map((item, index) => ({
          question: {
            id: `demo-${code}-${index + 1}`,
            type: item.type as Question["type"],
            text: kk ? item.textKk : item.textRu,
            options: (kk ? item.optionsKk : item.optionsRu) as Option[],
            context:
              code === "reading"
                ? {
                    text: kk ? readingGroup.contextTextKk : readingGroup.contextTextRu,
                    imageUrl: null,
                  }
                : null,
          },
          correct: item.correctOptionIds,
          explanation: kk ? item.explanationKk : item.explanationRu,
        })),
      };
    });
    if (selected.some((subject) => subject === null)) return null;
    return {
      id: demoVariant.id,
      title: kk ? demoVariant.titleKk : demoVariant.titleRu,
      subjects: selected.filter((subject) => subject !== null),
    };
  }

  const codes = [...mandatorySubjects, selection.p1, selection.p2];
  const variant = await getDb().variant.findFirst({
    where: { id: variantId === "free" ? "ent-demo" : variantId, ...(!premium && { isFree: true }) },
    select: {
      id: true,
      titleRu: true,
      titleKk: true,
      questions: {
        where: { subject: { code: { in: codes } } },
        orderBy: { orderNum: "asc" },
        include: {
          subject: { select: { code: true, nameRu: true, nameKk: true } },
          group: { select: { contextTextRu: true, contextTextKk: true, imageUrl: true } },
        },
      },
    },
  });
  if (!variant) return null;
  const kk = selection.lang === "kk";
  const subjects = codes.map((code) => {
    const rows = variant.questions.filter((row) => row.subject.code === code);
    return {
      code,
      name: (kk ? rows[0]?.subject.nameKk : rows[0]?.subject.nameRu) ?? code,
      questions: rows.map((row) => {
        if (row.type !== "SINGLE" && row.type !== "MULTIPLE")
          throw new Error("Invalid question type.");
        const question: Question = {
          id: row.id,
          type: row.type,
          text: kk ? row.textKk : row.textRu,
          options: optionsFromJson(kk ? row.optionsKk : row.optionsRu),
          context: row.group && {
            text: kk ? row.group.contextTextKk : row.group.contextTextRu,
            imageUrl: row.group.imageUrl,
          },
        };
        return {
          question,
          correct: correctIdsFromJson(row.correctOptionIds),
          explanation: kk ? row.explanationKk : row.explanationRu,
        };
      }),
    };
  });

  if (subjects.some(({ questions }) => questions.length === 0)) return null;
  return { id: variant.id, title: kk ? variant.titleKk : variant.titleRu, subjects };
}

export const guestCookie = "qadam_guest";

export function isGuestId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{32}$/.test(value);
}
