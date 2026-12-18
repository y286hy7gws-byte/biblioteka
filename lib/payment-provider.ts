import { getDb } from "@/lib/db";
import { planAccessUntil, plans, type PlanId } from "@/lib/plans";

export type CheckoutInput = { userId: string; planId: PlanId };
export interface PaymentProvider {
  createCheckout(input: CheckoutInput): Promise<{ checkoutUrl: string; paymentId: string }>;
  handleWebhook(payload: unknown): Promise<{ ok: boolean }>;
  cancelSubscription(userId: string): Promise<void>;
  refund(paymentId: string): Promise<void>;
}

export class MockPaymentProvider implements PaymentProvider {
  async createCheckout({ userId, planId }: CheckoutInput) {
    const payment = await getDb().paymentRecord.create({
      data: { userId, provider: "mock", plan: planId, amount: plans[planId].price },
    });
    return { checkoutUrl: `/api/payment/mock-confirm?id=${payment.id}`, paymentId: payment.id };
  }
  async handleWebhook(payload: unknown) {
    if (
      !payload ||
      typeof payload !== "object" ||
      !("paymentId" in payload) ||
      typeof payload.paymentId !== "string"
    )
      return { ok: false };
    const db = getDb();
    const payment = await db.paymentRecord.findUnique({ where: { id: payload.paymentId } });
    if (!payment) return { ok: false };
    if (payment.status === "PAID") return { ok: true };
    const user = await db.user.findUnique({
      where: { id: payment.userId },
      select: { referredById: true },
    });
    const now = new Date();
    await db.$transaction(async (tx) => {
      await tx.paymentRecord.update({ where: { id: payment.id }, data: { status: "PAID" } });
      await tx.user.update({
        where: { id: payment.userId },
        data: {
          plan: payment.plan,
          trialEndsAt: null,
          subscriptionUntil: planAccessUntil(payment.plan as PlanId, now),
        },
      });
      if (user?.referredById) {
        const code = await tx.referralCode.findFirst({ where: { ownerId: user.referredById } });
        const percent = Math.min(
          100,
          Math.max(0, Number(process.env.REFERRAL_COMMISSION_PERCENT ?? "20")),
        );
        if (code)
          await tx.referralPayment.upsert({
            where: { referredUserId: payment.userId },
            create: {
              referralCodeId: code.id,
              referredUserId: payment.userId,
              amountPaid: payment.amount,
              commission: Math.round((payment.amount * percent) / 100),
              payoutAt: new Date(now.getTime() + 14 * 86400000),
            },
            update: {
              amountPaid: payment.amount,
              commission: Math.round((payment.amount * percent) / 100),
              paidAt: now,
              payoutAt: new Date(now.getTime() + 14 * 86400000),
            },
          });
      }
    });
    return { ok: true };
  }
  async cancelSubscription(userId: string) {
    await getDb().user.update({
      where: { id: userId },
      data: { plan: "free", subscriptionUntil: null, trialEndsAt: null },
    });
  }
  async refund(paymentId: string) {
    await getDb().paymentRecord.update({
      where: { id: paymentId },
      data: { refundStatus: "REFUNDED", status: "REFUNDED", refundedAt: new Date() },
    });
  }
}

export class KaspiPaymentProvider implements PaymentProvider {
  async createCheckout(_input: CheckoutInput): Promise<{ checkoutUrl: string; paymentId: string }> {
    throw new Error("TODO: connect Kaspi checkout API and verify credentials.");
  }
  async handleWebhook(_payload: unknown): Promise<{ ok: boolean }> {
    throw new Error(
      "TODO: verify Kaspi webhook signature and apply confirmed payment idempotently.",
    );
  }
  async cancelSubscription(_userId: string): Promise<void> {
    throw new Error("TODO: call the provider cancellation API.");
  }
  async refund(_paymentId: string): Promise<void> {
    throw new Error("TODO: call the provider refund API.");
  }
}

export function paymentProvider(): PaymentProvider {
  return process.env.PAYMENT_PROVIDER === "kaspi"
    ? new KaspiPaymentProvider()
    : new MockPaymentProvider();
}
