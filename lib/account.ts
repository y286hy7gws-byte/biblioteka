import { connection } from "next/server";
import { auth } from "@/auth";
import { getDb } from "./db";
import { normalizeExpiredPlan } from "./entitlements";

export async function currentUser() {
  await connection();
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await getDb().user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      subscriptionUntil: true,
      goalScore: true,
      plan: true,
      trialEndsAt: true,
      referralCode: true,
    },
  });
  if (!user) return null;
  const normalized = await normalizeExpiredPlan(user.id);
  return {
    ...user,
    plan: normalized?.plan ?? "free",
    trialEndsAt: normalized?.trialEndsAt ?? null,
  };
}

export function hasSubscription(
  user: { plan: string; trialEndsAt: Date | null; subscriptionUntil: Date | null } | null,
) {
  const now = Date.now();
  return (
    !!user &&
    ((user.plan === "base" && !!user.trialEndsAt && user.trialEndsAt > new Date(now)) ||
      (user.plan !== "free" && !!user.subscriptionUntil && user.subscriptionUntil > new Date(now)))
  );
}

export function isAdmin(user: { id: string } | null) {
  return (
    !!user && (process.env.ADMIN_USER_IDS ?? "").split(",").some((id) => id.trim() === user.id)
  );
}

export function accountReturnTo(value: unknown) {
  if (typeof value !== "string") return "/account";
  if (/^\/results\/[a-f0-9]{32}$/.test(value)) return value;
  if (/^\/checkout\?plan=(?:base|sprint)&lang=(?:ru|kk)$/.test(value)) return value;
  if (/^\/practice(?:\?tab=mistakes)?$/.test(value)) return value;
  if (/^\/app(?:\/[a-z]+)?(?:\?topic=[^&]{1,120})?$/.test(value)) return value;
  return "/account";
}
