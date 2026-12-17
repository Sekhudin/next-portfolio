import type { ContentLocale } from "@/lib/content";

export function formatYearMonth(value: string, locale: ContentLocale): string {
  const parts = value.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]);

  if (!Number.isInteger(year) || !Number.isInteger(month)) {
    return value;
  }

  const date = new Date(Date.UTC(year, month - 1, 1));
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatExperienceRange(
  startDate: string,
  endDate: string | null,
  current: boolean,
  locale: ContentLocale,
  presentLabel: string,
): string {
  const start = formatYearMonth(startDate, locale);
  if (current || endDate === null) {
    return `${start} – ${presentLabel}`;
  }
  return `${start} – ${formatYearMonth(endDate, locale)}`;
}
