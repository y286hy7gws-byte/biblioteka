"use server";

import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/account";
import { getDb } from "@/lib/db";

export async function completePlanTask(taskId: string) {
  const user = await currentUser();
  if (!user) return;
  await getDb().planTask.updateMany({
    where: { id: taskId, userId: user.id, completedAt: null },
    data: { completedAt: new Date() },
  });
  revalidatePath("/plan");
}

export async function requestRefund() {
  const user = await currentUser();
  if (!user) return;
  const db = getDb();
  const plan = await db.studyPlan.findFirst({
    where: { userId: user.id, finalAttemptId: { not: null } },
    include: { tasks: true, refundRequest: true },
    orderBy: { startsAt: "desc" },
  });
  if (!plan || plan.refundRequest) return;
  const completed = plan.tasks.filter((task) => task.completedAt).length;
  const finalAttempt = await db.testAttempt.findUnique({
    where: { id: plan.finalAttemptId! },
    select: { finishedAt: true },
  });
  const baseline = await db.testAttempt.findUnique({
    where: { id: plan.baselineAttemptId },
    select: { id: true },
  });
  if (!finalAttempt || !baseline || !plan.tasks.length || completed / plan.tasks.length < 0.8)
    return;
  if (Date.now() - finalAttempt.finishedAt.getTime() > 7 * 86400000) return;
  await db.refundRequest.create({
    data: { userId: user.id, studyPlanId: plan.id },
  });
  revalidatePath("/plan");
  revalidatePath("/admin");
}
