import { getDb } from "@/lib/db";

export async function recordStudyActivity(userId: string) {
  const db = getDb();
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Almaty" }).format(new Date());
  await db.studyDay.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date },
    update: { activities: { increment: 1 } },
  });
  const dates = await db.studyDay.findMany({
    where: { userId },
    orderBy: { date: "desc" },
    take: 30,
    select: { date: true },
  });
  let streak = 0;
  const cursor = new Date(`${date}T12:00:00+06:00`);
  for (const row of dates) {
    const expected = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Almaty" }).format(cursor);
    if (row.date !== expected) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  for (const milestone of [3, 7, 30]) {
    if (streak >= milestone)
      await db.achievement.upsert({
        where: { userId_code: { userId, code: `streak_${milestone}` } },
        create: { userId, code: `streak_${milestone}` },
        update: {},
      });
  }
  return streak;
}
