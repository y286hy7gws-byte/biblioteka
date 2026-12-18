"use server";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/account";
import { paymentProvider } from "@/lib/payment-provider";
import { parsePlan } from "@/lib/plans";
import { z } from "zod";
export type CheckoutError = "unauthorized" | "invalid" | "failed" | null;
export async function payForPlan(_state: CheckoutError, data: FormData): Promise<CheckoutError> {
  const parsed = z
    .object({ plan: z.string(), terms: z.literal("on") })
    .safeParse({ plan: data.get("plan"), terms: data.get("terms") });
  const planId = parsed.success ? parsePlan(parsed.data.plan) : null;
  if (!planId) return "invalid";
  const user = await currentUser();
  if (!user) return "unauthorized";
  let checkout;
  try {
    checkout = await paymentProvider().createCheckout({ userId: user.id, planId });
  } catch {
    return "failed";
  }
  redirect(checkout.checkoutUrl);
}
export async function startDemoSubscription(state: CheckoutError, data: FormData) {
  return payForPlan(state, data);
}
