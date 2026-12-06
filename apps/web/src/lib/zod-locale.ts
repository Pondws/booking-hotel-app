import { z } from "zod";
import type { Locale } from "next-intl";

const REQUIRED: Record<Locale, string> = { th: "กรุณากรอกข้อมูลนี้", en: "This field is required" };

/**
 * zod's built-in messages (e.g. "Invalid email address") in the page's language; custom messages go through
 * lib/form-errors.ts. An empty required string (`min(1)` without a message) reads "required" instead of zod's
 * "expected string to have >=1 characters". Global config — only call it in the browser (forms validate client-side).
 */
export function setZodLocale(locale: Locale): void {
  z.config({
    ...(locale === "th" ? z.locales.th() : z.locales.en()),
    customError: (issue) =>
      issue.code === "too_small" && issue.origin === "string" && Number(issue.minimum) === 1
        ? REQUIRED[locale]
        : undefined,
  });
}
