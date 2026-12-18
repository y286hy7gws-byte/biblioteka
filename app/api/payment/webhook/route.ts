import { paymentProvider } from "@/lib/payment-provider";
import { z } from "zod";

export async function POST(request: Request) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret || request.headers.get("x-payment-secret") !== secret)
    return Response.json({ error: "unauthorized" }, { status: 401 });
  const input = z
    .object({ paymentId: z.string().min(1) })
    .safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "invalid_request" }, { status: 400 });
  const result = await paymentProvider().handleWebhook(input.data);
  return Response.json(result, { status: result.ok ? 200 : 400 });
}
