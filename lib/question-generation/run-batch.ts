import { getDb } from "@/lib/db";
import { generationSystemPrompt, OpenAICompatibleProvider } from "./provider";
import { validateGeneratedQuestion } from "./validation";
import type { Difficulty, LanguageCode } from "./types";

const BATCH_SIZE = 5;
const numericEnv = (name: string) => {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value >= 0 ? value : null;
};

export async function runGenerationBatch(jobId: string) {
  const db = getDb();
  const job = await db.generationJob.findUnique({
    where: { id: jobId },
    include: { questions: { select: { id: true } } },
  });
  if (!job) throw new Error("Generation job not found.");
  if (job.status !== "QUEUED" && job.status !== "RETRY")
    throw new Error("Job is not ready to run.");
  if (job.status === "RETRY" && job.attempts >= job.maxAttempts)
    throw new Error("Job retry limit reached.");
  const topic = await db.curriculumTopic.findUnique({
    where: { id: job.topicId },
    include: { source: true, subject: true },
  });
  if (
    !topic?.isVerified ||
    !topic.source.verifiedAt ||
    !topic.source.license ||
    !topic.source.sourceText?.trim()
  ) {
    throw new Error(
      "Generation requires a verified curriculum topic and licensed source material.",
    );
  }
  const inputRate = numericEnv("QADAM_INPUT_COST_PER_1M_USD");
  const outputRate = numericEnv("QADAM_OUTPUT_COST_PER_1M_USD");
  if (inputRate === null || outputRate === null)
    throw new Error("Configure provider token prices before running generation.");
  const provider = new OpenAICompatibleProvider();
  const remaining = Math.max(0, job.requestedCount - job.generatedCount);
  const count = Math.min(BATCH_SIZE, remaining);
  if (!count) throw new Error("Job already reached its requested count.");
  const excerpt = topic.source.sourceText;
  const maxOutputTokens = Math.min(10_000, Math.max(512, count * 1200));
  const request = {
    subjectCode: topic.subject.code,
    topicId: topic.id,
    competencies: Array.isArray(topic.competencies)
      ? topic.competencies.filter((x): x is string => typeof x === "string")
      : [],
    difficulty: job.difficulty as Difficulty,
    count,
    language: job.language as LanguageCode,
    source: {
      title: topic.source.title,
      version: topic.source.version,
      excerpt,
      license: topic.source.license,
    },
  };
  // Reserve against a byte-per-token upper bound plus fixed chat framing. This is
  // intentionally conservative for Unicode; the provider's reported usage is
  // still recorded after the bounded-output request finishes.
  const inputTokenUpperBound =
    Buffer.byteLength(generationSystemPrompt, "utf8") +
    Buffer.byteLength(JSON.stringify(request), "utf8") +
    1024;
  const estimatedCost =
    (inputTokenUpperBound * inputRate + maxOutputTokens * outputRate) / 1_000_000;
  const spent = Number(job.actualCostUsd ?? 0);
  if (spent + estimatedCost > Number(job.maxCostUsd))
    throw new Error("Configured budget cap is too low for the next batch.");
  const claimed = await db.generationJob.updateMany({
    where: { id: jobId, status: job.status },
    data: {
      status: "RUNNING",
      startedAt: new Date(),
      error: null,
      provider: provider.id,
      model: provider.model,
    },
  });
  if (claimed.count !== 1) throw new Error("Another worker already claimed this batch.");
  try {
    const response = await provider.generate(request, AbortSignal.timeout(90_000));
    const actualCost =
      (response.inputTokens * inputRate + response.outputTokens * outputRate) / 1_000_000;
    const sourceAttribution = `${topic.source.title} (${topic.source.version})${topic.source.url ? ` — ${topic.source.url}` : ""}`;
    const candidates = response.questions.slice(0, count).map((candidate) => {
      const question = { ...candidate, sourceAttribution };
      const validation = validateGeneratedQuestion(question);
      return {
        subjectId: topic.subjectId,
        topicId: topic.id,
        type: question.type,
        difficulty: question.difficulty,
        questionType: question.questionType,
        status: validation.valid ? "NEEDS_REVIEW" : "REJECTED",
        payload: question.translations,
        answerKey: question.correctOptionIds,
        explanation: {
          ru: question.translations.ru.explanation,
          kk: question.translations.kk.explanation,
        },
        sourceAttribution,
        translationOrigin: "AI_TRANSLATION_REQUIRES_REVIEW",
        sourceLanguage: question.sourceLanguage,
        contentHash: validation.contentHash,
        validationReport: validation,
        generatedBy: `${provider.id}:${provider.model}`,
        generationJobId: job.id,
      };
    });
    const nextGenerated = Math.min(
      job.requestedCount,
      job.generatedCount + response.questions.length,
    );
    const done = nextGenerated >= job.requestedCount;
    const actualOverCap = spent + actualCost > Number(job.maxCostUsd);
    await db.$transaction(async (tx) => {
      if (candidates.length)
        await tx.bankQuestion.createMany({ data: candidates });
      const duplicateOrInvalid = await tx.bankQuestion.count({
        where: { generationJobId: job.id, status: "REJECTED" },
      });
      await tx.generationJob.update({
        where: { id: job.id },
        data: {
          status: actualOverCap ? "FAILED" : done ? "COMPLETED" : "QUEUED",
          attempts: 0,
          generatedCount: nextGenerated,
          inputTokens: { increment: response.inputTokens },
          outputTokens: { increment: response.outputTokens },
          actualCostUsd: { increment: actualCost },
          acceptedCount: await tx.bankQuestion.count({
            where: { generationJobId: job.id, status: "NEEDS_REVIEW" },
          }),
          error: actualOverCap
            ? "Actual usage exceeded the configured budget; job stopped."
            : duplicateOrInvalid
              ? `${duplicateOrInvalid} candidate(s) failed validation; see question reports.`
              : null,
          completedAt: done || actualOverCap ? new Date() : null,
        },
      });
    });
    return { generated: response.questions.length, persisted: candidates.length, done };
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 500) : "Generation failed.";
    const failedAttempts = job.attempts + 1;
    await db.generationJob.update({
      where: { id: job.id },
      data: {
        attempts: failedAttempts,
        status: failedAttempts >= job.maxAttempts ? "FAILED" : "RETRY",
        error: message,
      },
    });
    throw error;
  }
}
