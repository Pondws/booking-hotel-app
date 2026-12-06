"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@booking/ui/components/button";
import { usePathname, useRouter } from "@/i18n/navigation";
import { markLoginGate } from "../auth-navigation";
import { useMe } from "../hooks";
import { isExplicitLogout, resetExplicitLogout } from "../logout-intent";

const noopSubscribe = () => () => {};

/**
 * False on the server and during hydration, true after. A Suspense boundary can hydrate after
 * `me` has already resolved (UserNav fetches it first), so gating on it keeps the first client
 * render equal to the server's "Loading…". Client-side navigations get `true` immediately.
 */
function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const t = useTranslations("auth.requireAuth");
  const tc = useTranslations("common.actions");
  const hydrated = useHydrated();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const current = search ? `${pathname}?${search}` : pathname;
  const { data: user, isPending, isError, refetch } = useMe();

  // A fresh mount starts clean (a stale flag from a logout elsewhere must not skip the redirect)
  useEffect(() => {
    resetExplicitLogout();
  }, []);

  useEffect(() => {
    // This page stays mounted under the login / register dialog, whose URL is already /login or /register
    if (user !== null || pathname === "/login" || pathname === "/register") return;
    // Explicit logout always lands home; any other session loss keeps the path in ?next
    if (isExplicitLogout()) {
      router.replace("/");
      return;
    }
    // Opens the login dialog over this page; replaced, so signing in must go to ?next (not back)
    markLoginGate();
    router.replace(`/login?next=${encodeURIComponent(current)}`);
  }, [user, current, pathname, router]);

  if (!hydrated) {
    return <p className="py-10 text-center text-muted-foreground">{t("loading")}</p>;
  }
  if (isError) {
    return (
      <div className="space-y-3 py-10 text-center">
        <p className="text-destructive">{t("error")}</p>
        <Button variant="outline" onClick={() => void refetch()}>
          {tc("retry")}
        </Button>
      </div>
    );
  }
  if (isPending || user === null) {
    return <p className="py-10 text-center text-muted-foreground">{t("loading")}</p>;
  }
  return <>{children}</>;
}
