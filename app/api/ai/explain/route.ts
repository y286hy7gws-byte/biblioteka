import { NextRequest } from "next/server";
import { currentUser, hasSubscription } from "@/lib/account";
import { AiUnavailable, explainQuestion } from "@/lib/ai-explain";
import { attemptOwners } from "@/lib/attempt-access";
import { getDb } from "@/lib/db";
import { reviewMistakes } from "@/lib/review";
import { isRecord } from "@/lib/test";
import { guestCookie, isGuestId } from "@/lib/test-data";

export async function POST(request: NextRequest) {
  const input: unknown = await request.json().catch(() => null);
  if (
    !isRecord(input) ||
    !isGuestId(input.attemptId) ||
    typeof input.questionId !== "string" ||
    input.questionId.length > 128
  ) {
    return Response.json({ error: "invalid_request" }, { status: 400 });
  }

  try {
    const user = await currentUser();
    if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
    const db = getDb();
    const attempt = await db.testAttempt.findFirst({
      where: {
        id: input.attemptId,
        OR: attemptOwners(user, request.cookies.get(guestCookie)?.value),
      },
      select: { variantId: true, detailsJson: true },
    });
    if (!attempt) return Response.json({ error: "not_found" }, { status: 404 });

    const details = isRecord(attempt.detailsJson) ? attempt.detailsJson : {};
    const mistakes = reviewMistakes(details.subjects);
    const index = mistakes.findIndex(({ id }) => id === input.questionId);
    if (index < 0) return Response.json({ error: "not_found" }, { status: 404 });
    if (index >= 3 && !hasSubscription(user))
      return Response.json({ error: "subscription_required" }, { status: 403 });

    const question = await db.question.findFirst({
      where: { id: input.questionId, variantId: attempt.variantId },
      select: {
        id: true,
        textRu: true,
        textKk: true,
        optionsRu: true,
        optionsKk: true,
        correctOptionIds: true,
        subject: { select: { nameRu: true, nameKk: true } },
        group: { select: { contextTextRu: true, contextTextKk: true } },
      },
    });
    if (!question) return Response.json({ error: "not_found" }, { status: 404 });

    const kk = details.lang === "kk";
    const mistake = mistakes[index];
    const feedback = kk
      ? `Сіздің жауабыңыз: ${mistake.response || "жауап берілмеді"}. Дұрыс жауап: ${mistake.solution}.`
      : `Ваш ответ: ${mistake.response || "нет ответа"}. Правильный ответ: ${mistake.solution}.`;
    const explanation = await explainQuestion({
      id: question.id,
      lang: kk ? "kk" : "ru",
      subject: kk ? question.subject.nameKk : question.subject.nameRu,
      question: kk ? question.textKk : question.textRu,
      options: kk ? question.optionsKk : question.optionsRu,
      correctOptionIds: question.correctOptionIds,
      context: (kk ? question.group?.contextTextKk : question.group?.contextTextRu) ?? null,
    });
    return Response.json({ explanation, feedback });
  } catch (error) {
    if (error instanceof AiUnavailable)
      return Response.json({ error: "ai_unavailable" }, { status: 503 });
    console.error("Failed to generate explanation", error);
    return Response.json({ error: "explanation_failed" }, { status: 502 });
  }
}
