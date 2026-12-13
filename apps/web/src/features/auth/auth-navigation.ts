"use client";

import { useSearchParams } from "next/navigation";
import { createContext, useCallback, useContext } from "react";
import type { Locale } from "next-intl";
import { safeNextPath } from "@booking/shared";
import { usePathname, useRouter } from "@/i18n/navigation";

/**
 * Login / register come in two forms:
 * - the dialog (`AuthDialogProvider`, opened from the header or the wishlist heart): plain React state,
 *   the URL never changes; signing in or closing it leaves the user on the page underneath;
 * - the full pages /login and /register: protected pages (`RequireAuth` → /login?next=), the Google error
 *   redirect (/login?oauth_error=) and the password-reset links land there; signing in goes to ?next.
 */

export type AuthView = "login" | "register";

export type AuthDialogApi = {
  open: (view: AuthView) => void;
  close: () => void;
};

/** Set by AuthDialogProvider (opening the dialog) and by AuthDialog (inside it). */
export const AuthDialogContext = createContext<AuthDialogApi | null>(null);

/** True inside the dialog version of the login / register forms. */
export const InAuthDialogContext = createContext(false);

/** Opens the login / register dialog over the current page. */
export function useAuthDialog(): AuthDialogApi {
  const api = useContext(AuthDialogContext);
  if (!api) throw new Error("useAuthDialog must be used inside AuthDialogProvider");
  return api;
}

/**
 * Where the user goes after signing in (locale-less, like every in-app path): the full page uses ?next;
 * the dialog stays on the page it was opened over.
 */
export function useAuthTarget(): string {
  const inDialog = useContext(InAuthDialogContext);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  if (inDialog) {
    const search = searchParams.toString();
    return search ? `${pathname}?${search}` : pathname;
  }
  return safeNextPath(searchParams.get("next"));
}

/** Google sign-in leaves the site, so its return path carries the current language. */
export function googleReturnPath(target: string, locale: Locale): string {
  return target === "/" ? `/${locale}` : `/${locale}${target}`;
}

/** Keeps ?next when switching between the /login and /register pages. */
export function withNext(path: "/login" | "/register", next: string): string {
  return next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`;
}

/** After signing in / registering: close the dialog (same page), or go to `target` from the full page. */
export function useLeaveAuth(): (target: string) => void {
  const inDialog = useContext(InAuthDialogContext);
  const dialog = useContext(AuthDialogContext);
  const router = useRouter();
  return useCallback(
    (target: string) => {
      if (inDialog && dialog) dialog.close();
      else router.replace(target);
    },
    [inDialog, dialog, router],
  );
}
