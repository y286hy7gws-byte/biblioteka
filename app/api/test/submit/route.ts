import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { currentUser, hasSubscription } from "@/lib/account";
import { ownsAttempt } from "@/lib/attempt-access";
import { findDemoAttempt, saveDemoAttempt } from "@/lib/demo-attempts";
import { getDb } from "@/lib/db";
import { scoreQuestion } from "@/lib/scoring";
import { guestCookie, isGuestId, loadTest } from "@/lib/test-data";
import { isRecord, normalizeAnswers, parseSelection } from "@/lib/test";

export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => null);
  if (!isRecord(body)) return NextResponse.json({ error: "invalid_request" }, { status: 400 });

  const { variantId, attemptId: requestedId, guestId: requestedGuest } = body;
  const selection = parseSelection({
    lang: body.lang,
    p1: body.p1SubjectCode ?? body.p1,
    p2: body.p2SubjectCode ?? body.p2,
  });
  if (
    typeof variantId !== "string" ||
    !variantId ||
    variantId.length > 128 ||
    !selection ||
    (requestedId !== undefined && !isGuestId(requestedId)) ||
    (requestedGuest !== undefined && !isGuestId(requestedGuest))
  ) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const attemptId = requestedId ?? randomBytes(16).toString("hex");
  const cookieGuest = request.cookies.get(guestCookie)?.value;
  const guestId = isGuestId(cookieGuest)
    ? cookieGuest
    : (requestedGuest ?? randomBytes(16).toString("hex"));

  const success = () => {
    const response = NextResponse.json({ attemptId });
    response.cookies.set(guestCookie, guestId, {
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return response;
  };

  if (!process.env.DATABASE_URL && process.env.NODE_ENV === "development") {
    const existing = findDemoAttempt(attemptId);
    if (existing) {
      if (existing.guestSessionId === guestId) return success();
      return NextResponse.json({ error: "attempt_conflict" }, { status: 409 });
    }
    try {
      const test = await loadTest(variantId, selection, false);
      if (!test) return NextResponse.json({ error: "test_unavailable" }, { status: 404 });
      const questions = test.subjects.flatMap((subject) =>
        subject.questions.map(({ question }) => question),
      );
      const answers = normalizeAnswers(body.answers, questions);
      if (!answers) return NextResponse.json({ error: "invalid_answers" }, { status: 400 });
      const subjects = test.subjects.map(({ code, name, questions }) => {
        const reviewed = questions.map(({ question, correct, explanation }) => {
          const selected = answers[question.id] ?? [];
          return {
            id: question.id,
            type: question.type,
            text: question.text,
            options: question.options,
            selected,
            correct,
            explanation,
            ...scoreQuestion(question, correct, selected),
          };
        });
        return {
          code,
          name,
          questions: reviewed,
          score: reviewed.reduce((sum, item) => sum + item.earned, 0),
          maxScore: reviewed.reduce((sum, item) => sum + item.maxScore, 0),
        };
      });
      saveDemoAttempt({
        id: attemptId,
        guestSessionId: guestId,
        p1SubjectCode: selection.p1,
        p2SubjectCode: selection.p2,
        score: subjects.reduce((sum, subject) => sum + subject.score, 0),
        maxScore: subjects.reduce((sum, subject) => sum + subject.maxScore, 0),
        detailsJson: { lang: selection.lang, subjects },
      });
      return success();
    } catch (error) {
      console.error("Failed to submit local demo test", error);
      return NextResponse.json({ error: "submit_failed" }, { status: 500 });
    }
  }

  try {
    const db = getDb();
    const user = await currentUser();
    const existing = await db.testAttempt.findUnique({
      where: { id: attemptId },
    });
    if (existing) {
      if (ownsAttempt(existing, user, guestId)) return success();
      return NextResponse.json({ error: "attempt_conflict" }, { status: 409 });
    }

    const premium = hasSubscription(user);
    const test = await loadTest(variantId, selection, premium);
    if (!test) return NextResponse.json({ error: "test_unavailable" }, { status: 404 });

    const questions = test.subjects.flatMap((subject) =>
      subject.questions.map(({ question }) => question),
    );
    const answers = normalizeAnswers(body.answers, questions);
    if (!answers) return NextResponse.json({ error: "invalid_answers" }, { status: 400 });

    const subjects = test.subjects.map(({ code, name, questions }) => {
      const reviewed = questions.map(({ question, correct, explanation }) => {
        const selected = answers[question.id] ?? [];
        return {
          id: question.id,
          type: question.type,
          text: question.text,
          options: question.options,
          selected,
          correct,
          explanation,
          ...scoreQuestion(question, correct, selected),
        };
      });
      return {
        code,
        name,
        questions: reviewed,
        score: reviewed.reduce((sum, item) => sum + item.earned, 0),
        maxScore: reviewed.reduce((sum, item) => sum + item.maxScore, 0),
      };
    });

    try {
      await db.testAttempt.create({
        data: {
          id: attemptId,
          userId: user?.id,
          guestSessionId: user ? null : guestId,
          variantId: test.id,
          p1SubjectCode: selection.p1,
          p2SubjectCode: selection.p2,
          score: subjects.reduce((sum, subject) => sum + subject.score, 0),
          maxScore: subjects.reduce((sum, subject) => sum + subject.maxScore, 0),
          detailsJson: { lang: selection.lang, subjects },
          finishedAt: new Date(),
        },
      });
    } catch (error) {
      if (!isRecord(error) || error.code !== "P2002") throw error;
      const concurrent = await db.testAttempt.findUnique({
        where: { id: attemptId },
      });
      if (!concurrent || !ownsAttempt(concurrent, user, guestId)) {
        return NextResponse.json({ error: "attempt_conflict" }, { status: 409 });
      }
    }

    // The first authenticated diagnostic anchors a 30-day plan. Later tests are
    // recorded as the final attempt only after the plan window has opened.
    if (user) {
      const activePlan = await db.studyPlan.findFirst({
        where: { userId: user.id, finalAttemptId: null },
        orderBy: { startsAt: "desc" },
      });
      if (activePlan && Date.now() >= activePlan.finalAttemptAvailableAt.getTime()) {
        await db.studyPlan.update({
          where: { id: activePlan.id },
          data: { finalAttemptId: attemptId },
        });
      } else if (!activePlan) {
        const weakSubjects = [...subjects]
          .sort((a, b) => a.score / Math.max(a.maxScore, 1) - b.score / Math.max(b.maxScore, 1))
          .slice(0, 3)
          .map((subject) => subject.code);
        const bankTasks = await db.bankQuestion.findMany({
          where: {
            status: "APPROVED",
            subject: { code: { in: weakSubjects } },
          },
          include: { topic: true },
          orderBy: { createdAt: "asc" },
          take: 90,
        });
        const plan = await db.studyPlan.create({
          data: {
            userId: user.id,
            baselineAttemptId: attemptId,
            baselineTopicScores: Object.fromEntries(
              subjects.map((subject) => [
                subject.code,
                { score: subject.score, maxScore: subject.maxScore },
              ]),
            ),
            finalAttemptAvailableAt: new Date(Date.now() + 29 * 86400000),
          },
        });
        await db.planTask.createMany({
          data: Array.from({ length: 30 }, (_, index) => {
            const topic = bankTasks[index % Math.max(bankTasks.length, 1)];
            return {
              userId: user.id,
              studyPlanId: plan.id,
              day: index + 1,
              taskId: topic?.id ?? `review-${weakSubjects[index % weakSubjects.length]}`,
              title: topic
                ? `Решить задание: ${topic.topic.titleRu}`
                : `Повторить темы: ${weakSubjects[index % weakSubjects.length]}`,
              topic: topic?.topic.titleRu ?? weakSubjects[index % weakSubjects.length],
            };
          }),

        });
      }
    }

    return success();
  } catch (error) {
    console.error("Failed to submit test", error);
    return NextResponse.json({ error: "submit_failed" }, { status: 500 });
  }
}
