"use server";

import { revalidatePath } from "next/cache";
import { currentUser, isAdmin } from "@/lib/account";
import { getDb } from "@/lib/db";
import { resolveLanguage } from "@/lib/i18n-server";
import { aiConfigErrorMessage, isAiProviderConfigured, resolveAiProviderConfig } from "@/lib/ai-config";
import { runGenerationBatch } from "@/lib/question-generation/run-batch";

function rate(name: string) {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export async function createGenerationJob(form: FormData) {
  const lang = await resolveLanguage();
  const kk = lang === "kk";
  const user = await currentUser();
  if (!isAdmin(user)) throw new Error("Forbidden");
  const topicId = String(form.get("topicId") ?? "");
  const count = Number(form.get("count"));
  const difficulty = String(form.get("difficulty"));
  const language = String(form.get("language"));
  const budget = Number(form.get("budget"));
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > 10_000 ||
    !["EASY", "MEDIUM", "HARD"].includes(difficulty) ||
    !["ru", "kk"].includes(language) ||
    !Number.isFinite(budget) ||
    budget <= 0 ||
    budget > 100
  ) {
    throw new Error(
      kk ? "Генерация сұранысы дұрыс емес." : "Invalid generation request.",
    );
  }
  const topic = await getDb().curriculumTopic.findUnique({
    where: { id: topicId },
    include: { source: true },
  });
  if (
    !topic?.isVerified ||
    !topic.source.verifiedAt ||
    !topic.source.license ||
    !topic.source.sourceText?.trim()
  )
    throw new Error(
      kk
        ? "Лицензияланған дереккөз мәтіні бар расталған тақырыпты таңдаңыз."
        : "Choose a verified topic with licensed source text.",
    );
  const aiConfig = resolveAiProviderConfig();
  if (!isAiProviderConfigured(aiConfig)) throw new Error(aiConfigErrorMessage());
  if (rate("QADAM_INPUT_COST_PER_1M_USD") === null || rate("QADAM_OUTPUT_COST_PER_1M_USD") === null)
    throw new Error(
      kk
        ? "Генерацияны кезекке қою алдында ортада токен бағаларын орнатыңыз."
        : "Set token prices in environment before queueing a generation.",
    );
  await getDb().generationJob.create({
    data: {
      subjectId: topic.subjectId,
      topicId,
      requestedCount: count,
      difficulty,
      language,
      provider: aiConfig.source,
      model: aiConfig.model,
      maxCostUsd: budget,
      createdBy: user!.id,
    },
  });
  revalidatePath("/admin/generation");
}

export async function runNextBatch(form: FormData) {
  const user = await currentUser();
  if (!isAdmin(user)) throw new Error("Forbidden");
  const jobId = String(form.get("jobId") ?? "");
  await runGenerationBatch(jobId);
  revalidatePath("/admin/generation");
}

export async function reviewBankQuestion(form: FormData) {
  const user = await currentUser();
  if (!isAdmin(user)) throw new Error("Forbidden");
  const id = String(form.get("questionId") ?? "");
  const action = String(form.get("decision") ?? "");
  const lang = await resolveLanguage();
  const kk = lang === "kk";
  if (!["APPROVED", "REJECTED"].includes(action))
    throw new Error(
      kk ? "Тексеру шешімі дұрыс емес." : "Invalid review decision.",
    );
  await getDb().$transaction(async (tx) => {
    const question = await tx.bankQuestion.findFirst({
      where: { id, status: "NEEDS_REVIEW" },
      include: { topic: true },
    });
    if (!question)
      throw new Error(
        kk ? "Сұрақ енді тексеру күтпейді." : "Question is no longer awaiting review.",
      );
    const reviewedAt = new Date();
    await tx.bankQuestion.update({
      where: { id },
      data: {
        status: action,
        reviewedBy: user!.id,
        reviewedAt,
        ...(action === "APPROVED" ? { publishedAt: reviewedAt } : {}),
      },
    });
    if (action === "APPROVED") {
      const translations = question.payload as {
        ru: { question: string; options: { id: string; text: string }[] };
        kk: { question: string; options: { id: string; text: string }[] };
      };
      const explanation = question.explanation as { ru: string; kk: string };
      const existing = await tx.question.findMany({
        where: { subjectId: question.subjectId, variantId: "question-bank-published" },
        select: { orderNum: true },
        orderBy: { orderNum: "desc" },
        take: 1,
      });
      const orderNum = (existing[0]?.orderNum ?? 0) + 1;
      await tx.variant.upsert({
        where: { id: "question-bank-published" },
        create: {
          id: "question-bank-published",
          titleRu: "Банк заданий Qadam",
          titleKk: "Qadam тапсырмалар қоры",
          isFree: false,
        },
        update: {},
      });
      await tx.question.create({
        data: {
          id: question.id,
          variantId: "question-bank-published",
          subjectId: question.subjectId,
          curriculumTopicId: question.topicId,
          orderNum,
          type:
            Array.isArray(question.answerKey) && question.answerKey.length > 1
              ? "MULTIPLE"
              : "SINGLE",
          questionType: question.questionType,
          difficulty: question.difficulty,
          reviewStatus: "APPROVED",
          sourceAttribution: question.sourceAttribution,
          translationOrigin: question.translationOrigin,
          contentHash: question.contentHash,
          topic: question.topic.titleRu,
          textRu: translations.ru.question,
          textKk: translations.kk.question,
          optionsRu: translations.ru.options,
          optionsKk: translations.kk.options,
          correctOptionIds: question.answerKey as import("@prisma/client").Prisma.InputJsonValue,
          explanationRu: explanation.ru,
          explanationKk: explanation.kk,
        },
      });
    }
  });
  revalidatePath("/admin/generation");
}
