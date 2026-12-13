import { currentUser } from "@/lib/account";
import { isRecord } from "@/lib/test";

export async function POST(request: Request) {
  if (!await currentUser()) return Response.json({ error: "unauthorized" }, { status: 401 });

  const input: unknown = await request.json().catch(() => null);
  if (
    !isRecord(input) ||
    (input.provider !== "freedom_pay" && input.provider !== "tiptop_pay" && input.provider !== "kaspi")
  ) return Response.json({ error: "invalid_provider" }, { status: 400 });

  return Response.json({ error: "payment_provider_not_configured" }, { status: 501 });
}
