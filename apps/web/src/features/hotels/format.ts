import { useMemo } from "react";
import { useLocale, useTranslations, type Locale } from "next-intl";

/** Intl locale per site language: Thai = Thai months + Buddhist-era year; English = `12 Apr 2027`. */
const INTL_LOCALE: Record<Locale, string> = { th: "th-TH", en: "en-GB" };

export const intlLocale = (locale: Locale) => INTL_LOCALE[locale];

/** Money in the API's currency, e.g. `฿3,200`. */
export function formatMoney(amount: number, currency: string, locale: Locale): string {
  return new Intl.NumberFormat(INTL_LOCALE[locale], {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(amount);
}

export const formatNumber = (n: number, locale: Locale) => n.toLocaleString(INTL_LOCALE[locale]);

// `YYYY-MM-DD` wire dates are calendar dates; format them in UTC so the day never shifts.
// One formatter for all three parts: a Thai year formatted alone comes out as `พ.ศ. 2570`, not `2570`.
const dayMonthYear = Object.fromEntries(
  Object.entries(INTL_LOCALE).map(([locale, tag]) => [
    locale,
    new Intl.DateTimeFormat(tag, { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }),
  ]),
) as Record<Locale, Intl.DateTimeFormat>;

const parts = (iso: string, locale: Locale) => {
  const found = dayMonthYear[locale].formatToParts(new Date(`${iso}T00:00:00.000Z`));
  const get = (type: Intl.DateTimeFormatPartTypes) => found.find((p) => p.type === type)?.value ?? "";
  return { day: get("day"), month: get("month"), year: get("year") };
};

/** `12 เม.ย. 2570` / `12 Apr 2027` */
export function formatDate(iso: string, locale: Locale): string {
  const { day, month, year } = parts(iso, locale);
  return `${day} ${month} ${year}`;
}

/** `เม.ย. 2570` / `Apr 2027` */
export function formatMonthYear(iso: string, locale: Locale): string {
  const { month, year } = parts(iso, locale);
  return `${month} ${year}`;
}

/** `12 – 15 เม.ย. 2570`, `28 เม.ย. – 2 พ.ค. 2570`, `30 ธ.ค. 2569 – 2 ม.ค. 2570` (same shapes in English) */
export function formatDateRange(checkIn: string, checkOut: string, locale: Locale): string {
  const a = parts(checkIn, locale);
  const b = parts(checkOut, locale);
  if (a.year !== b.year) return `${formatDate(checkIn, locale)} – ${formatDate(checkOut, locale)}`;
  if (a.month !== b.month) return `${a.day} ${a.month} – ${b.day} ${b.month} ${b.year}`;
  return `${a.day} – ${b.day} ${b.month} ${b.year}`;
}

/** Booking.com-style word key for a 1–5 average (`common.rating.*`). */
function ratingKey(avg: number) {
  if (avg >= 4.5) return "excellent";
  if (avg >= 4) return "veryGood";
  if (avg >= 3.5) return "good";
  if (avg >= 3) return "fair";
  return "poor";
}

/**
 * Formatters bound to the page's language (works in Server and Client Components):
 * `money`, `number`, `date`, `monthYear`, `dateRange`, and the labels `nights` (`3 คืน` / `3 nights`),
 * `guests`, `reviews` (`128 รีวิว` or "no reviews yet") and `ratingWord`.
 */
export function useFormat() {
  const locale = useLocale();
  const units = useTranslations("common.units");
  const rating = useTranslations("common.rating");
  return useMemo(
    () => ({
      locale,
      money: (amount: number, currency: string) => formatMoney(amount, currency, locale),
      number: (n: number) => formatNumber(n, locale),
      date: (iso: string) => formatDate(iso, locale),
      monthYear: (iso: string) => formatMonthYear(iso, locale),
      dateRange: (checkIn: string, checkOut: string) => formatDateRange(checkIn, checkOut, locale),
      nights: (count: number) => units("nights", { count }),
      guests: (count: number) => units("guests", { count }),
      reviews: (count: number) => units("reviews", { count }),
      ratingWord: (avg: number) => rating(ratingKey(avg)),
    }),
    [locale, units, rating],
  );
}

export type Format = ReturnType<typeof useFormat>;
