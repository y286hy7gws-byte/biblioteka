import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";
import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { loadEnvFile } from "node:process";
import { asyncBufferFromFile, parquetReadObjects } from "hyparquet";
import {
  normalizeParquetRow,
  parquetBankVariantId,
  parquetExamTopic,
  parquetExamVariantId,
  parquetSourceAttribution,
  parquetSubjectByCode,
  parquetTopic,
} from "../lib/parquet-import.ts";

const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");
const skipExam = args.has("--skip-exam");

const dataDir = join(process.cwd(), "data");
const files = existsSync(dataDir)
  ? readdirSync(dataDir)
      .filter((name) => name.endsWith(".parquet"))
      .sort()
  : [];

if (!files.length) {
  console.error("В папке data/ не найдено parquet-файлов.");
  process.exit(1);
}

const stats = {
  rows: 0,
  skipped: 0,
  duplicates: 0,
  unique: 0,
  subjects: {},
};
const bySubject = new Map();

for (const file of files) {
  const parquet = await asyncBufferFromFile(join(dataDir, file));
  const rows = await parquetReadObjects({ file: parquet });
  for (const row of rows) {
    stats.rows++;
    const item = normalizeParquetRow(row);
    if (!item) {
      stats.skipped++;
      continue;
    }
    if (!bySubject.has(item.subjectCode)) bySubject.set(item.subjectCode, new Map());
    const subjectItems = bySubject.get(item.subjectCode);
    if (subjectItems.has(item.contentHash)) {
      stats.duplicates++;
      continue;
    }
    subjectItems.set(item.contentHash, { ...item, sourceFile: file });
  }
}

for (const [code, items] of [...bySubject.entries()].sort(([a], [b]) => a.localeCompare(b))) {
  stats.subjects[code] = items.size;
  stats.unique += items.size;
}

console.log(
  `Прочитано ${files.length} файлов: строк ${stats.rows}, уникальных ${stats.unique}, дублей ${stats.duplicates}, пропущено ${stats.skipped}.`,
);
console.log("По предметам:", stats.subjects);

if (dryRun) {
  console.log("Dry-run: изменения в БД не вносились.");
  process.exit(0);
}

if (existsSync(".env")) loadEnvFile(".env");
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("Укажите DATABASE_URL для базы данных.");
const adapter = connectionString.startsWith("file:")
  ? new PrismaBetterSqlite3({ url: connectionString.slice(5) })
  : new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

function bankQuestionData(item, subjectId, orderNum) {
  return {
    variantId: parquetBankVariantId,
    subjectId,
    orderNum,
    type: "SINGLE",
    textRu: item.text,
    textKk: item.text,
    optionsRu: item.options,
    optionsKk: item.options,
    correctOptionIds: item.correctOptionIds,
    reviewStatus: "APPROVED",
    sourceAttribution: parquetSourceAttribution(item.sourceFile),
    translationOrigin: "KK_SOURCE_ONLY",
    questionType: "TEXT",
    difficulty: null,
    contentHash: item.contentHash,
    topic: parquetTopic,
    explanationRu: null,
    explanationKk: null,
  };
}

async function syncVariantQuestions(variantId, rowsBySubject) {
  const result = { created: 0, updated: 0, unchanged: 0 };
  for (const [subjectId, rows] of rowsBySubject) {
    const existing = await prisma.question.findMany({
      where: { variantId, subjectId },
      select: { id: true, orderNum: true, contentHash: true },
    });
    const byOrder = new Map(existing.map((question) => [question.orderNum, question]));
    const toCreate = [];
    for (const data of rows) {
      const found = byOrder.get(data.orderNum);
      if (!found) {
        toCreate.push(data);
      } else if (found.contentHash === data.contentHash) {
        result.unchanged++;
      } else {
        await prisma.question.update({ where: { id: found.id }, data });
        result.updated++;
      }
    }
    for (let index = 0; index < toCreate.length; index += 500) {
      await prisma.question.createMany({ data: toCreate.slice(index, index + 500) });
    }
    result.created += toCreate.length;
  }
  return result;
}

function examDemoHash(data) {
  return createHash("sha256")
    .update(
      JSON.stringify({
        textRu: data.textRu,
        textKk: data.textKk,
        optionsRu: data.optionsRu,
        optionsKk: data.optionsKk,
        correctOptionIds: data.correctOptionIds,
        topic: data.topic,
      }),
    )
    .digest("hex");
}

try {
  await prisma.variant.upsert({
    where: { id: parquetBankVariantId },
    create: {
      id: parquetBankVariantId,
      titleRu: "Банк вопросов из датасета",
      titleKk: "Дереккөздегі сұрақтар банкі",
      isFree: true,
    },
    update: {
      titleRu: "Банк вопросов из датасета",
      titleKk: "Дереккөздегі сұрақтар банкі",
      isFree: true,
    },
  });

  const subjectIds = new Map();
  const bankRowsBySubject = new Map();
  for (const [code, itemsMap] of [...bySubject.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const meta = parquetSubjectByCode[code];
    const items = [...itemsMap.values()];
    const subject = await prisma.subject.upsert({
      where: { code },
      create: {
        code,
        nameRu: meta.nameRu,
        nameKk: meta.nameKk,
        isMandatory: meta.isMandatory,
        questionCount: items.length,
      },
      update: {},
    });
    subjectIds.set(code, subject.id);
    bankRowsBySubject.set(
      subject.id,
      items.map((item, index) => bankQuestionData(item, subject.id, index + 1)),
    );
  }

  const bankResult = await syncVariantQuestions(parquetBankVariantId, bankRowsBySubject);
  console.log(
    `Банк ${parquetBankVariantId}: создано ${bankResult.created}, обновлено ${bankResult.updated}, без изменений ${bankResult.unchanged}.`,
  );

  if (skipExam) {
    console.log("Пробный вариант пропущен (--skip-exam).");
  } else {
    const demoVariant = await prisma.variant.findUnique({
      where: { id: "ent-demo" },
      select: {
        id: true,
        questions: {
          where: { subject: { code: { in: ["reading", "math_lit"] } } },
          orderBy: { orderNum: "asc" },
        },
      },
    });
    const demoQuestions = demoVariant?.questions ?? [];
    const demoSubjects = await prisma.subject.findMany({
      where: { code: { in: ["reading", "math_lit"] } },
      select: { id: true, code: true },
    });
    const demoSubjectIds = new Map(demoSubjects.map((subject) => [subject.code, subject.id]));
    const readingId = demoSubjectIds.get("reading");
    const mathLitId = demoSubjectIds.get("math_lit");
    const demoByCode = new Map([
      [
        "reading",
        demoQuestions
          .filter((question) => question.subjectId === readingId)
          .sort((a, b) => a.orderNum - b.orderNum),
      ],
      [
        "math_lit",
        demoQuestions
          .filter((question) => question.subjectId === mathLitId)
          .sort((a, b) => a.orderNum - b.orderNum),
      ],
    ]);
    const historyItems = [...(bySubject.get("history_kz")?.values() ?? [])];
    const examProfileCodes = ["biology", "english", "geography", "law", "world_history"].filter(
      (code) => bySubject.has(code) && subjectIds.has(code),
    );
    const canBuildExam =
      !!readingId &&
      !!mathLitId &&
      (demoByCode.get("reading")?.length ?? 0) > 0 &&
      (demoByCode.get("math_lit")?.length ?? 0) > 0 &&
      historyItems.length > 0 &&
      examProfileCodes.length > 0;

    if (!canBuildExam) {
      console.warn(
        "Пробный вариант не создан: нужны демо-вопросы reading/math_lit из ent-demo (выполните npm run seed) и импортированные профильные предметы.",
      );
    } else {
      await prisma.variant.upsert({
        where: { id: parquetExamVariantId },
        create: {
          id: parquetExamVariantId,
          titleRu: "Пробный вариант ЕНТ · банк вопросов",
          titleKk: "ҰБТ сынақ нұсқасы · сұрақтар банкі",
          isFree: true,
        },
        update: {
          titleRu: "Пробный вариант ЕНТ · банк вопросов",
          titleKk: "ҰБТ сынақ нұсқасы · сұрақтар банкі",
          isFree: true,
        },
      });

      const examRowsBySubject = new Map();
      const examSamples = [
        ["history_kz", historyItems.slice(0, 20)],
        ...examProfileCodes.map((code) => [code, [...bySubject.get(code).values()].slice(0, 40)]),
      ];
      for (const [code, items] of examSamples) {
        const subjectId = subjectIds.get(code);
        if (!subjectId) continue;
        examRowsBySubject.set(
          subjectId,
          items.map((item, index) => ({
            ...bankQuestionData(item, subjectId, index + 1),
            variantId: parquetExamVariantId,
            topic: parquetExamTopic,
          })),
        );
      }
      for (const [code, subjectId] of [
        ["reading", readingId],
        ["math_lit", mathLitId],
      ]) {
        const rows = (demoByCode.get(code) ?? []).map((question, index) => {
          const data = {
            variantId: parquetExamVariantId,
            subjectId,
            orderNum: index + 1,
            type: question.type,
            textRu: question.textRu,
            textKk: question.textKk,
            optionsRu: question.optionsRu,
            optionsKk: question.optionsKk,
            correctOptionIds: question.correctOptionIds,
            reviewStatus: question.reviewStatus,
            sourceAttribution: question.sourceAttribution,
            translationOrigin: question.translationOrigin,
            questionType: question.questionType,
            difficulty: question.difficulty,
            curriculumTopicId: question.curriculumTopicId,
            topic: question.topic,
            groupId: question.groupId,
            explanationRu: question.explanationRu,
            explanationKk: question.explanationKk,
          };
          return { ...data, contentHash: examDemoHash(data) };
        });
        examRowsBySubject.set(subjectId, rows);
      }
      const examResult = await syncVariantQuestions(parquetExamVariantId, examRowsBySubject);
      const examCount = [...examRowsBySubject.values()].reduce((sum, rows) => sum + rows.length, 0);
      console.log(
        `Пробный вариант ${parquetExamVariantId}: ${examCount} вопросов (создано ${examResult.created}, обновлено ${examResult.updated}, без изменений ${examResult.unchanged}).`,
      );
    }
  }
} finally {
  await prisma.$disconnect();
}
