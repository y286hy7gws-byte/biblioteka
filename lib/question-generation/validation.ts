import { createHash } from "node:crypto";
import type { GeneratedQuestion } from "./types";

export type ValidationIssue = { code: string; message: string; severity: "ERROR" | "REVIEW" };
export type ValidationResult = { valid: boolean; contentHash: string; issues: ValidationIssue[] };

const clean = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

export function validateGeneratedQuestion(question: GeneratedQuestion): ValidationResult {
  const issues: ValidationIssue[] = [];
  const fail = (code: string, message: string) =>
    issues.push({ code, message, severity: "ERROR" as const });
  if (
    !question ||
    ![
      "SINGLE",
      "MULTIPLE",
      "CALCULATION",
      "TEXT_ANALYSIS",
      "TABLE_ANALYSIS",
      "DIAGRAM_ANALYSIS",
    ].includes(question.type)
  )
    fail("invalid_type", "Unsupported question type.");
  if (!question || !["EASY", "MEDIUM", "HARD"].includes(question.difficulty))
    fail("invalid_difficulty", "Unsupported difficulty.");
  if (!question || !["TEXT", "TABLE", "DIAGRAM"].includes(question.questionType))
    fail("invalid_question_presentation", "Unsupported question presentation.");
  if (!question || !["ru", "kk"].includes(question.sourceLanguage))
    fail("invalid_source_language", "Source language must be ru or kk.");
  const idsByLanguage = new Map<string, string[]>();
  for (const lang of ["ru", "kk"] as const) {
    const translation = question?.translations?.[lang];
    if (!translation || !clean(translation.question) || !clean(translation.explanation)) {
      fail(`missing_${lang}`, `Missing ${lang} question or explanation.`);
      continue;
    }
    const options = translation.options;
    if (!Array.isArray(options) || options.length < 2 || options.length > 8) {
      fail(`options_${lang}`, `Expected 2 to 8 ${lang} options.`);
      continue;
    }
    const ids = options.map((option) => option?.id);
    if (
      options.some((option) => !option || !clean(option.id) || !clean(option.text)) ||
      new Set(ids).size !== ids.length
    )
      fail(`invalid_options_${lang}`, `Options in ${lang} must have unique ids and nonempty text.`);
    idsByLanguage.set(lang, ids);
  }
  if (idsByLanguage.has("ru") && idsByLanguage.has("kk")) {
    const ru = idsByLanguage.get("ru")!;
    const kk = idsByLanguage.get("kk")!;
    if (ru.length !== kk.length || ru.some((id) => !kk.includes(id)))
      fail("translation_option_mismatch", "Russian and Kazakh option ids must match.");
  }
  const correct = question?.correctOptionIds;
  const expected = question?.type === "SINGLE" ? 1 : question?.type === "MULTIPLE" ? null : null;
  if (
    !Array.isArray(correct) ||
    !correct.length ||
    new Set(correct).size !== correct.length ||
    correct.some((id) => !idsByLanguage.get("ru")?.includes(id))
  )
    fail("invalid_answer_key", "Answer key must reference existing unique options.");
  else if (expected && correct.length !== expected)
    fail("single_answer_count", "SINGLE questions require exactly one correct answer.");
  else if (question?.type === "MULTIPLE" && correct.length < 2)
    fail("multiple_answer_count", "MULTIPLE questions require at least two correct answers.");
  if (!clean(question?.sourceAttribution))
    fail("missing_source", "Source attribution is required.");
  const ruQuestion = question?.translations?.ru?.question;
  const kkQuestion = question?.translations?.kk?.question;
  if (
    clean(ruQuestion) &&
    clean(kkQuestion) &&
    ruQuestion.trim().toLowerCase() === kkQuestion.trim().toLowerCase()
  ) {
    issues.push({
      code: "same_language_text",
      message: "Both language versions are identical; review translation provenance.",
      severity: "REVIEW",
    });
  }
  // Language identity, ambiguity, topicality and explanation correctness require independent reviewers.
  issues.push({
    code: "human_review_required",
    message:
      "Verify language quality, topic alignment, ambiguity, source fidelity and explanation independently.",
    severity: "REVIEW",
  });
  const normalized = question
    ? JSON.stringify({
        type: question.type,
        translations: question.translations,
        answers: [...(question.correctOptionIds ?? [])].sort(),
      })
        .toLowerCase()
        .replace(/\s+/g, " ")
    : "invalid";
  const contentHash = createHash("sha256").update(normalized).digest("hex");
  return { valid: !issues.some((issue) => issue.severity === "ERROR"), contentHash, issues };
}
