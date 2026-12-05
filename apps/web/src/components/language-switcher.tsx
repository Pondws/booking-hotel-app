"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Languages } from "lucide-react";
import { Button } from "@booking/ui/components/button";
import { useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

const LOCALE_PREFIX = new RegExp(`^/(${routing.locales.join("|")})(?=/|$)`);

/** Switches th ⇄ en on the same page, keeping the query string and hash (the proxy remembers the choice). */
export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useTranslations("common.language");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const next = locale === "th" ? "en" : "th";

  return (
    <Button
      variant="ghost"
      size="sm"
      lang={next}
      aria-label={`${t("label")}: ${t(next)}`}
      disabled={isPending}
      onClick={() => {
        // Read at click time (not usePathname/useSearchParams) so the header never blocks prerendering
        const { pathname, search, hash } = window.location;
        const path = pathname.replace(LOCALE_PREFIX, "") || "/";
        startTransition(() => router.replace(`${path}${search}${hash}`, { locale: next, scroll: false }));
      }}
    >
      <Languages aria-hidden className="size-4" />
      <span>{next === "en" ? "EN" : "ไทย"}</span>
    </Button>
  );
}
