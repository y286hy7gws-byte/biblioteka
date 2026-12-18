import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { currentUser, hasSubscription } from "@/lib/account";
import { demoPaymentsEnabled, demoSubscriptionUntil } from "@/lib/demo-subscription";
import { formatUntil } from "@/lib/format-date";
import { resolveLanguage } from "@/lib/i18n-server";
import { parsePlan, plans } from "@/lib/plans";
import DashboardView from "./dashboard-view";

type Props = {
  searchParams: Promise<{
    welcome?: string | string[];
    plan?: string | string[];
    lang?: string | string[];
  }>;
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const lang = await resolveLanguage(first(query.lang));
  return { title: lang === "kk" ? "Дайындық · Qadam" : "Подготовка · Qadam" };
}

async function Content({ searchParams }: Props) {
  await connection();
  const query = await searchParams;
  const lang = await resolveLanguage(first(query.lang));
  const welcome = first(query.welcome) === "1";
  const planId = parsePlan(first(query.plan));

  let user = null;
  try {
    user = await currentUser();
  } catch (error) {
    console.error("Failed to load account for dashboard", error);
  }

  const demo = demoPaymentsEnabled();
  const demoUntil = demo ? await demoSubscriptionUntil() : null;
  const subscriptionActive = hasSubscription(user) || demoUntil !== null;
  const until = user?.subscriptionUntil ? new Date(user.subscriptionUntil) : demoUntil;
  const untilLabel = until ? formatUntil(until, lang) : null;
  const planName = planId ? (lang === "kk" ? plans[planId].nameKk : plans[planId].nameRu) : null;

  return (
    <DashboardView
      userName={user?.name ?? null}
      subscriptionActive={subscriptionActive}
      untilLabel={untilLabel}
      planName={planName}
      welcome={welcome && subscriptionActive}
      lang={lang}
    />
  );
}

export default function DashboardPage(props: Props) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto mt-16 h-48 max-w-3xl animate-pulse rounded-2xl bg-indigo-50" />
      }
    >
      <Content {...props} />
    </Suspense>
  );
}

export const instant = false;
