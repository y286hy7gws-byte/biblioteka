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
  days: number;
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
    descriptionRu: "Доступ к тренировочным вариантам и ИИ-разбору ошибок. Подходит, чтобы готовиться в своём темпе.",
    descriptionKk: "Жаттығу нұсқалары мен қателерді ЖИ талдауына қолжетімділік. Өз қарқыныңмен дайындалуға арналған.",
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
    popular: true,
  },
  sprint: {
    id: "sprint",
    nameRu: "Спринт до гранта",
    nameKk: "Грантқа дейінгі спринт",
    price: 11990,
    periodRu: "за курс",
    periodKk: "курс үшін",
    durationRu: "Доступ на 90 дней",
    durationKk: "90 күнге қолжетімді",
    descriptionRu: "Интенсивная подготовка к экзамену: все варианты, ИИ-разбор и тренажёр в Telegram.",
    descriptionKk: "Емтиханға қарқынды дайындық: барлық нұсқалар, ЖИ талдауы және Telegram жаттықтырғышы.",
    featuresRu: [
      "Всё из тарифа «Базовый»",
      "Тренажёр в Telegram",
      "Интенсивный план до гранта",
      "Приоритетная поддержка",
    ],
    featuresKk: [
      "«Базалық» тарифтегінің барлығы",
      "Telegram жаттықтырғышы",
      "Грантқа дейінгі қарқынды жоспар",
      "Басымдықты қолдау",
    ],
    days: 90,
    popular: false,
  },
};

export function parsePlan(value: unknown): PlanId | null {
  return typeof value === "string" && (planIds as readonly string[]).includes(value) ? value as PlanId : null;
}

export function formatPrice(price: number) {
  return `${new Intl.NumberFormat("ru-RU").format(price)} ₸`;
}
