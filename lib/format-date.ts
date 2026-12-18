export function formatUntil(date: Date, lang: "ru" | "kk") {
  const parts = new Intl.DateTimeFormat(lang === "kk" ? "kk-KZ" : "ru-KZ", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Almaty",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `${part("day")} ${part("month")} ${part("year")}`.trim();
}
