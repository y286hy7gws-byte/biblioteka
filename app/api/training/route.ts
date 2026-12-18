import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { currentUser, hasSubscription } from "@/lib/account";
import { getDb } from "@/lib/db";
import { recordStudyActivity } from "@/lib/study-activity";

const sessionInput = z
  .object({
    mode: z.literal("session"),
    subjectId: z.string().min(1).max(128),
    topic: z.string().min(1).max(160),
    correctCount: z.number().int().min(0),
    total: z.number().int().min(1).max(10),
  })
  .refine((v) => v.correctCount <= v.total);
const answerInput = z.object({
  questionId: z.string().min(1).max(128),
  selected: z.array(z.string().min(1).max(20)).max(10),
});
export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!hasSubscription(user))
    return NextResponse.json({ error: "subscription_required" }, { status: 403 });
  const params = z
    .object({
      subject: z.string().min(1).max(128),
      topic: z.string().min(1).max(160).optional(),
    })
    .safeParse({
      subject: request.nextUrl.searchParams.get("subject"),
      topic: request.nextUrl.searchParams.get("topic") ?? undefined,
    });
  if (!params.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const questions = await getDb().question.findMany({
    where: params.data.topic
      ? { subjectId: params.data.subject, topic: params.data.topic }
      : { subjectId: params.data.subject, topic: { not: "Без темы" } },
    take: 10,
    orderBy: { orderNum: "asc" },
    select: {
      id: true,
      topic: true,
      type: true,
      textRu: true,
      textKk: true,
      optionsRu: true,
      optionsKk: true,
      correctOptionIds: true,
      explanationRu: true,
      explanationKk: true,
    },
  });
  return NextResponse.json({ questions });
}
export async function POST(request: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!hasSubscription(user))
    return NextResponse.json({ error: "subscription_required" }, { status: 403 });
  const body: unknown = await request.json().catch(() => null);
  const session = sessionInput.safeParse(body);
  const db = getDb();
  if (session.success) {
    const value = session.data;
    await db.practiceSession.create({
      data: {
        userId: user.id,
        subjectId: value.subjectId,
        topic: value.topic,
        correct: value.correctCount,
        total: value.total,
      },
    });
    await recordStudyActivity(user.id);
    return NextResponse.json({ ok: true });
  }
  const answer = answerInput.safeParse(body);
  if (!answer.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const q = await db.question.findUnique({
    where: { id: answer.data.questionId },
    select: { id: true, correctOptionIds: true, optionsRu: true, optionsKk: true },
  });
  if (!q) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const correctIds = Array.isArray(q.correctOptionIds)
    ? q.correctOptionIds.filter((id): id is string => typeof id === "string")
    : [];
  const rawOptions =
    Array.isArray(q.optionsRu) && q.optionsRu.length > 0 ? q.optionsRu : q.optionsKk;
  const options = Array.isArray(rawOptions)
    ? rawOptions.filter(
        (option): option is { id: string } =>
          typeof option === "object" &&
          option !== null &&
          typeof (option as { id?: unknown }).id === "string",
      )
    : [];
  if (!answer.data.selected.every((id) => options.some((option) => option.id === id)))
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  const correct =
    answer.data.selected.length === correctIds.length &&
    answer.data.selected.every((id) => correctIds.includes(id));
  await db.answerAttempt.create({ data: { userId: user.id, questionId: q.id, correct } });
  await recordStudyActivity(user.id);
  return NextResponse.json({ ok: true, correct });
}
