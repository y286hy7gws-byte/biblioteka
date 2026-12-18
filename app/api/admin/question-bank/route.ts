import { currentUser, isAdmin } from "@/lib/account";
import { getDb } from "@/lib/db";

const values = (value: string | null, allowed: string[]) =>
  value && allowed.includes(value) ? value : undefined;

export async function GET(request: Request) {
  if (!isAdmin(await currentUser())) return Response.json({ error: "forbidden" }, { status: 403 });
  const url = new URL(request.url);
  const subjectId = url.searchParams.get("subjectId") || undefined;
  const topicId = url.searchParams.get("topicId") || undefined;
  const difficulty = values(url.searchParams.get("difficulty"), ["EASY", "MEDIUM", "HARD"]);
  const status = values(url.searchParams.get("status"), [
    "DRAFT",
    "NEEDS_REVIEW",
    "APPROVED",
    "REJECTED",
  ]);
  const language = values(url.searchParams.get("language"), ["ru", "kk"]);
  const source = url.searchParams.get("source")?.slice(0, 160);
  const page = Math.max(1, Math.min(10_000, Number(url.searchParams.get("page")) || 1));
  const pageSize = Math.max(1, Math.min(100, Number(url.searchParams.get("pageSize")) || 25));
  const where = {
    ...(subjectId && { subjectId }),
    ...(topicId && { topicId }),
    ...(difficulty && { difficulty }),
    ...(status && { status }),
    ...(source && { sourceAttribution: { contains: source, mode: "insensitive" as const } }),
  };
  const db = getDb();
  const [total, items] = await Promise.all([
    db.bankQuestion.count({ where }),
    db.bankQuestion.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        subjectId: true,
        topicId: true,
        type: true,
        difficulty: true,
        status: true,
        questionType: true,
        payload: true,
        answerKey: true,
        explanation: true,
        sourceAttribution: true,
        translationOrigin: true,
        validationReport: true,
        createdAt: true,
      },
    }),
  ]);
  const filtered = language
    ? items.map(({ payload, explanation, ...item }) => ({
        ...item,
        payload: (payload as Record<string, unknown>)[language],
        explanation: (explanation as Record<string, unknown>)[language],
      }))
    : items;
  return Response.json({
    data: filtered,
    meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
  });
}
