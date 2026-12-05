"use client";

import { useLocale, useTranslations } from "next-intl";
import { GOOGLE_LOGIN_ERRORS, type GoogleLoginError } from "@booking/shared";
import { Button } from "@booking/ui/components/button";
import { googleLoginUrl } from "../api";
import { googleReturnPath } from "../auth-navigation";

const ERROR_KEYS = {
  unavailable: "unavailable",
  failed: "failed",
  not_allowed: "notAllowed",
} as const satisfies Record<GoogleLoginError, string>;

/** Message for `/login?oauth_error=` in the page's language; null when absent or unknown. */
export function useGoogleLoginErrorMessage(value: string | null): string | null {
  const t = useTranslations("auth.google");
  const known = GOOGLE_LOGIN_ERRORS.find((e) => e === value);
  return known ? t(ERROR_KEYS[known]) : null;
}

/** "or" divider + a full-width link that starts the Google flow, returning to `next` (or the page under the dialog). */
export function GoogleLoginButton({ next }: { next: string }) {
  const t = useTranslations("auth.google");
  const locale = useLocale();
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {t("or")}
        <span className="h-px flex-1 bg-border" />
      </div>
      <Button asChild variant="outline" className="w-full">
        <a href={googleLoginUrl(googleReturnPath(next, locale))}>{t("continue")}</a>
      </Button>
    </div>
  );
}
