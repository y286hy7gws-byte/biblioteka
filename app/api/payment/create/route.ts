import { currentUser } from "@/lib/account";
import { paymentProvider } from "@/lib/payment-provider";
import { parsePlan } from "@/lib/plans";
import { z } from "zod";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  const parsed = z.object({ plan: z.string() }).safeParse(await request.json().catch(() => null));
  const planId = parsed.success ? parsePlan(parsed.data.plan) : null;
  if (!planId) return Response.json({ error: "invalid_request" }, { status: 400 });
  try {
    return Response.json(await paymentProvider().createCheckout({ userId: user.id, planId }));
  } catch {
    return Response.json({ error: "payment_provider_unavailable" }, { status: 503 });
  }
}
