import { defineRouting } from "next-intl/routing";

/**
 * Every page lives under `/th/...` or `/en/...` (app/[locale]). Thai is the default: a bare path such as
 * `/hotels` (old links, API emails, OAuth `next`) is redirected by src/proxy.ts to the visitor's language
 * (NEXT_LOCALE cookie, then Accept-Language, then Thai).
 */
export const routing = defineRouting({
  locales: ["th", "en"],
  defaultLocale: "th",
});
