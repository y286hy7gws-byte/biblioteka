import { currentUser } from "@/lib/account";
import { paymentProvider } from "@/lib/payment-provider";
import { getDb } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  if (process.env.PAYMENT_PROVIDER === "kaspi")
    return NextResponse.json({ error: "disabled" }, { status: 404 });
  const user = await currentUser();
  if (!user) return NextResponse.redirect(new URL("/account", request.url));
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const payment = await getDb().paymentRecord.findFirst({ where: { id, userId: user.id } });
  if (!payment) return NextResponse.json({ error: "not_found" }, { status: 404 });
  await paymentProvider().handleWebhook({ paymentId: payment.id });
  return NextResponse.redirect(new URL("/app?payment=success", request.url));
}
