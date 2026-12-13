import { auth } from "@/auth";
import { getDb } from "./db";

export async function currentUser() {
  const session = await auth();
  if (!session?.user?.id) return null;
  return getDb().user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, name: true, subscriptionUntil: true, goalScore: true },
  });
}

export function hasSubscription(user: { subscriptionUntil: Date | null } | null) {
  return !!user?.subscriptionUntil && user.subscriptionUntil.getTime() > Date.now();
}

export function isAdmin(user: { id: string } | null) {
  return !!user && (process.env.ADMIN_USER_IDS ?? "").split(",").some((id) => id.trim() === user.id);
}

export function accountReturnTo(value: unknown) {
  if (typeof value !== "string") return "/account";
  if (/^\/results\/[a-f0-9]{32}$/.test(value)) return value;
  if (/^\/checkout\?plan=(?:base|sprint)&lang=(?:ru|kk)$/.test(value)) return value;
  if (/^\/app(?:\/[a-z]+)?(?:\?topic=[^&]{1,120})?$/.test(value)) return value;
  return "/account";
}
