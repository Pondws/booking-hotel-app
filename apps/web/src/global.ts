import type { routing } from "@/i18n/routing";
import type { Messages as AppMessages } from "@/messages";

// Typed locales + message keys for useTranslations / getTranslations (a wrong key fails typecheck)
declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: AppMessages;
  }
}
