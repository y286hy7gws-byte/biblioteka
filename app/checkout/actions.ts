"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/account";
import { demoPaymentsEnabled, demoSubscriptionCookie } from "@/lib/demo-subscription";
import { getDb } from "@/lib/db";
import { parsePlan, plans } from "@/lib/plans";

export type CheckoutError = "unauthorized" | "invalid" | "failed" | null;

const paymentMethods = ["kaspi", "freedom", "card"];

function readCheckout(data: FormData) {
  const planId = parsePlan(data.get("plan"));
  const method = data.get("method");
  if (!planId || typeof method !== "string" || !paymentMethods.includes(method) || data.get("terms") !== "on") return null;
  return { planId, method, lang: data.get("lang") === "kk" ? "kk" : "ru" } as const;
}

export async function payForPlan(_state: CheckoutError, data: FormData): Promise<CheckoutError> {
  const input = readCheckout(data);
  if (!input) return "invalid";

  let user;
  try {
    user = await currentUser();
  } catch (error) {
    console.error("Failed to load account for checkout", error);
    return "failed";
  }
  if (!user) return "unauthorized";

  const now = new Date();
  const start = user.subscriptionUntil && user.subscriptionUntil > now ? user.subscriptionUntil : now;
  const until = new Date(start.getTime() + plans[input.planId].days * 24 * 60 * 60 * 1000);

  try {
    await getDb().user.update({ where: { id: user.id }, data: { subscriptionUntil: until } });
  } catch (error) {
    console.error("Failed to activate subscription", error);
    return "failed";
  }

  redirect(`/dashboard?welcome=1&plan=${input.planId}&lang=${input.lang}`);
}

export async function startDemoSubscription(_state: CheckoutError, data: FormData): Promise<CheckoutError> {
  if (!demoPaymentsEnabled()) return "invalid";
  const input = readCheckout(data);
  if (!input) return "invalid";

  const until = new Date(Date.now() + plans[input.planId].days * 24 * 60 * 60 * 1000);
  (await cookies()).set(demoSubscriptionCookie, until.toISOString(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: plans[input.planId].days * 24 * 60 * 60,
  });

  redirect(`/dashboard?welcome=1&plan=${input.planId}&lang=${input.lang}`);
}
