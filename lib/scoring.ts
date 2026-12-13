import type { Question } from "./test";

export function scoreQuestion(question: Question, correct: string[], selected: string[]) {
  const maxScore = question.type === "SINGLE" ? 1 : 2;
  const key = new Set(correct);
  if (
    key.size !== correct.length ||
    (question.type === "SINGLE" ? key.size !== 1 : key.size < 2 || key.size > 3) ||
    correct.some((id) => !question.options.some((option) => option.id === id))
  ) {
    throw new Error(`Invalid answer key for question ${question.id}.`);
  }

  const missing = correct.filter((id) => !selected.includes(id));
  const extra = selected.filter((id) => !key.has(id));
  const errors = missing.length + extra.length;
  const earned = errors === 0 ? maxScore : maxScore === 2 && errors === 1 ? 1 : 0;
  return { earned, maxScore, missing, extra };
}
