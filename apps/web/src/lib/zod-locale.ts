import { z } from "zod";
import type { Locale } from "next-intl";

/**
 * zod's built-in messages (e.g. "Invalid email address") in the page's language; custom messages go through
 * lib/form-errors.ts. Global config — only call it in the browser (forms validate client-side).
 */
export function setZodLocale(locale: Locale): void {
  z.config(locale === "th" ? z.locales.th() : z.locales.en());
}
