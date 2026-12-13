// A provider adapter must authenticate the raw request and apply confirmed transactions idempotently.
export function POST() {
  return Response.json({ error: "payment_provider_not_configured" }, { status: 501 });
}
