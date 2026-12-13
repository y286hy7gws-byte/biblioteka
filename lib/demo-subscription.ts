import { cookies } from "next/headers";

export const demoSubscriptionCookie = "qadam_demo_sub";

// Демо-оплата доступна только в локальной разработке без подключённой базы.
// С реальным DATABASE_URL или в production этот путь полностью отключён.
export function demoPaymentsEnabled() {
  return process.env.NODE_ENV === "development" && !process.env.DATABASE_URL;
}

export async function demoSubscriptionUntil() {
  if (!demoPaymentsEnabled()) return null;
  const raw = (await cookies()).get(demoSubscriptionCookie)?.value;
  if (!raw) return null;
  const until = new Date(raw);
  return Number.isNaN(until.getTime()) || until.getTime() <= Date.now() ? null : until;
}
