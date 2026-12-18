import test from "node:test";
import assert from "node:assert/strict";
import { validateGeneratedQuestion } from "../lib/question-generation/validation.ts";
import { mandatorySubjects, profileSubjects } from "../lib/test.ts";

const sample = () => ({
  type: "SINGLE",
  difficulty: "EASY",
  questionType: "TEXT",
  translations: {
    ru: {
      question: "Сколько будет 2 + 2?",
      options: [
        { id: "a", text: "4" },
        { id: "b", text: "5" },
      ],
      explanation: "2 + 2 = 4.",
    },
    kk: {
      question: "2 + 2 неше болады?",
      options: [
        { id: "a", text: "4" },
        { id: "b", text: "5" },
      ],
      explanation: "2 + 2 = 4.",
    },
  },
  correctOptionIds: ["a"],
  sourceAttribution: "Approved math source, 2026",
  sourceLanguage: "ru",
});

test("accepts structurally valid bilingual single-choice draft but requires human review", () => {
  const result = validateGeneratedQuestion(sample());
  assert.equal(result.valid, true);
  assert.match(result.contentHash, /^[a-f0-9]{64}$/);
  assert.ok(result.issues.some((issue) => issue.code === "human_review_required"));
});

test("rejects answer keys that point outside the options", () => {
  const question = sample();
  question.correctOptionIds = ["missing"];
  const result = validateGeneratedQuestion(question);
  assert.equal(result.valid, false);
  assert.ok(result.issues.some((issue) => issue.code === "invalid_answer_key"));
});

test("rejects different option ids across translations", () => {
  const question = sample();
  question.translations.kk.options[0].id = "x";
  const result = validateGeneratedQuestion(question);
  assert.equal(result.valid, false);
  assert.ok(result.issues.some((issue) => issue.code === "translation_option_mismatch"));
});

test("rejects duplicate option identifiers", () => {
  const question = sample();
  question.translations.ru.options[1].id = "a";
  const result = validateGeneratedQuestion(question);
  assert.equal(result.valid, false);
  assert.ok(result.issues.some((issue) => issue.code === "invalid_options_ru"));
});

test("rejects a multiple-choice item with only one correct option", () => {
  const question = sample();
  question.type = "MULTIPLE";
  const result = validateGeneratedQuestion(question);
  assert.equal(result.valid, false);
  assert.ok(result.issues.some((issue) => issue.code === "multiple_answer_count"));
});

test("rejects unsupported presentation metadata and source languages", () => {
  const question = sample();
  question.questionType = "AUDIO";
  question.sourceLanguage = "en";
  const result = validateGeneratedQuestion(question);
  assert.equal(result.valid, false);
  assert.ok(result.issues.some((issue) => issue.code === "invalid_question_presentation"));
  assert.ok(result.issues.some((issue) => issue.code === "invalid_source_language"));
});

test("Qadam's subject selector covers all 15 official profile subjects", () => {
  const expected = [
    "math",
    "physics",
    "informatics",
    "biology",
    "chemistry",
    "geography",
    "world_history",
    "english",
    "law",
    "kazakh_language",
    "kazakh_literature",
    "russian_language",
    "russian_literature",
    "german",
    "french",
  ];
  assert.deepEqual(
    profileSubjects.map((subject) => subject.code),
    expected,
  );
  assert.deepEqual(mandatorySubjects, ["history_kz", "reading", "math_lit"]);
  assert.equal(new Set(profileSubjects.map((subject) => subject.code)).size, 15);
});
