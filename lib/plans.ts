export const planIds = ["base", "sprint"] as const;
export type PlanId = (typeof planIds)[number];

export type Plan = {
  id: PlanId;
  nameRu: string;
  nameKk: string;
  price: number;
  periodRu: string;
  periodKk: string;
  durationRu: string;
  durationKk: string;
  descriptionRu: string;
  descriptionKk: string;
  featuresRu: string[];
  featuresKk: string[];
  days?: number;
  accessUntil?: string;
  popular: boolean;
};

export const plans: Record<PlanId, Plan> = {
  base: {
    id: "base",
    nameRu: "Базовый",
    nameKk: "Базалық",
    price: 3990,
    periodRu: "/ мес",
    periodKk: "/ ай",
    durationRu: "Доступ на 30 дней",
    durationKk: "30 күнге қолжетімді",
    descriptionRu:
      "Доступ к тренировочным вариантам и ИИ-разбору ошибок. Подходит, чтобы готовиться в своём темпе.",
    descriptionKk:
      "Жаттығу нұсқалары мен қателерді ЖИ талдауына қолжетімділік. Өз қарқыныңмен дайындалуға арналған.",
    featuresRu: [
      "Все тренировочные варианты ЕНТ",
      "ИИ-разбор ошибок",
      "История результатов и аналитика",
      "План подготовки на каждый день",
    ],
    featuresKk: [
      "Барлық жаттығу ҰБТ нұсқалары",
      "Қателерді ЖИ талдауы",
      "Нәтижелер тарихы мен талдау",
      "Күн сайынғы дайындық жоспары",
    ],
    days: 30,
    popular: false,
  },
  sprint: {
    id: "sprint",
    nameRu: "Спринт до гранта",
    nameKk: "Грантқа дейінгі спринт",
    price: 11990,
    periodRu: "за курс",
    periodKk: "курс үшін",
    durationRu: "Доступ до 10 июля 2027",
    durationKk: "2027 жылдың 10 шілдесіне дейін қолжетімді",
    descriptionRu:
      "Интенсивная подготовка к экзамену: все варианты, ИИ-разбор и тренажёр в Telegram (скоро).",
    descriptionKk:
      "Емтиханға қарқынды дайындық: барлық нұсқалар, ЖИ талдауы және Telegram жаттықтырғышы (жақында).",
    featuresRu: [
      "Всё из тарифа «Базовый»",
      "Тренажёр в Telegram — скоро",
      "Интенсивный план до гранта",
      "Приоритетная поддержка",
    ],
    featuresKk: [
      "«Базалық» тарифтегінің барлығы",
      "Telegram жаттықтырғышы — жақында",
      "Грантқа дейінгі қарқынды жоспар",
      "Басымдықты қолдау",
    ],
    accessUntil: "2027-07-10T23:59:59.999+05:00",
    popular: true,
  },
};

export function planAccessUntil(planId: PlanId, now = new Date()) {
  const plan = plans[planId];
  if (plan.accessUntil) return new Date(plan.accessUntil);
  return new Date(now.getTime() + (plan.days ?? 0) * 86400000);
}

export function parsePlan(value: unknown): PlanId | null {
  return typeof value === "string" && (planIds as readonly string[]).includes(value)
    ? (value as PlanId)
    : null;
}

export function formatPrice(price: number) {
  return `${new Intl.NumberFormat("ru-RU").format(price)} ₸`;
}
