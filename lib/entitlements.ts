import { getDb } from "@/lib/db";

export function hasPaidAccess(
  user: { plan: string; trialEndsAt: Date | null; subscriptionUntil: Date | null } | null,
) {
  if (!user) return false;
  const now = Date.now();
  return (
    (user.plan === "base" && !!user.trialEndsAt && user.trialEndsAt.getTime() > now) ||
    (user.plan !== "free" && !!user.subscriptionUntil && user.subscriptionUntil.getTime() > now)
  );
}

export async function normalizeExpiredPlan(userId: string) {
  const db = getDb();
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { plan: true, trialEndsAt: true, subscriptionUntil: true },
  });
  if (
    user?.plan === "base" &&
    user.trialEndsAt &&
    user.trialEndsAt <= new Date() &&
    (!user.subscriptionUntil || user.subscriptionUntil <= new Date())
  ) {
    await db.user.update({ where: { id: userId }, data: { plan: "free", trialEndsAt: null } });
    return { ...user, plan: "free", trialEndsAt: null };
  }
  return user;
}
