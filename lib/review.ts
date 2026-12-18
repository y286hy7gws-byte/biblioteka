import { isRecord } from "./test";

export function readReview(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((subject: unknown) => {
    if (!isRecord(subject) || typeof subject.name !== "string" || !Array.isArray(subject.questions))
      return [];
    const questions = subject.questions.flatMap((question: unknown) => {
      if (
        !isRecord(question) ||
        typeof question.id !== "string" ||
        typeof question.text !== "string" ||
        !Array.isArray(question.options) ||
        !Array.isArray(question.selected) ||
        !Array.isArray(question.correct) ||
        typeof question.earned !== "number"
      )
        return [];

      const options = question.options;
      const selected = question.selected.filter((id): id is string => typeof id === "string");
      const correct = question.correct.filter((id): id is string => typeof id === "string");
      function labels(ids: string[]) {
        return ids
          .flatMap((id) =>
            options.flatMap((option: unknown) =>
              isRecord(option) && option.id === id && typeof option.text === "string"
                ? [option.text]
                : [],
            ),
          )
          .join(", ");
      }

      return [
        {
          id: question.id,
          text: question.text,
          selected,
          correct,
          response: labels(selected),
          solution: labels(correct),
          explanation: typeof question.explanation === "string" ? question.explanation : null,
          earned: question.earned,
          maxScore: typeof question.maxScore === "number" ? question.maxScore : 1,
        },
      ];
    });
    return [
      {
        code: typeof subject.code === "string" ? subject.code : subject.name,
        name: subject.name,
        questions,
        score: questions.reduce((total, question) => total + question.earned, 0),
        maxScore: questions.reduce((total, question) => total + question.maxScore, 0),
      },
    ];
  });
}

export function reviewMistakes(value: unknown) {
  return readReview(value).flatMap(({ name, questions }) =>
    questions
      .filter((question) => question.earned < question.maxScore)
      .map((question) => ({ ...question, subject: name })),
  );
}
