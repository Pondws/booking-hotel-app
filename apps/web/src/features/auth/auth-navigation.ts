"use client";

import { createContext, useCallback, useContext } from "react";
import type { Locale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

const LOCALE_PREFIX = new RegExp(`^/(${routing.locales.join("|")})(?=/|$)`);

/**
 * /login and /register open as a dialog over the current page on client navigations (app/@modal
 * intercepts them) and as a full page on a hard load. This module decides where to go when the
 * user signs in or closes the dialog.
 */

/** True inside the dialog version of the login / register forms. */
export const InAuthModalContext = createContext(false);

// Set by RequireAuth before it *replaces* a protected page with /login: going back would then skip
// that page, so a sign-in must go to ?next instead. A module flag like logout-intent: only soft
// navigations open the dialog, and those keep module state.
let loginGate = false;
export const markLoginGate = (): void => {
  loginGate = true;
};
export const resetLoginGate = (): void => {
  loginGate = false;
};

const AUTH_PATHS = ["/login", "/register", "/forgot-password", "/reset-password"];

// The page the dialog was opened over (with its locale prefix), so Google sign-in (which leaves the site)
// can come back to it without a ?next in the URL. Lost on a reload — the full /login page then falls back to "/".
let returnPath: string | null = null;

/** Call right before opening /login or /register (link click / router.push). */
export function rememberReturnPath(): void {
  const { pathname, search } = window.location;
  if (!AUTH_PATHS.includes(pathname.replace(LOCALE_PREFIX, "") || "/")) returnPath = pathname + search;
}

/**
 * Where Google sign-in should land, in the current language: ?next when there is one (locale-less, like
 * every in-app path), else the page under the dialog.
 */
export function googleReturnPath(next: string, locale: Locale): string {
  if (next !== "/") return `/${locale}${next}`;
  return returnPath ?? `/${locale}`;
}

/** Keeps ?next when switching between /login and /register. */
export function withNext(path: "/login" | "/register", next: string): string {
  return next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`;
}

/** After signing in / registering: back to the page under the dialog, or to `target` on the full page. */
export function useLeaveAuth(): (target: string) => void {
  const inModal = useContext(InAuthModalContext);
  const router = useRouter();
  return useCallback(
    (target: string) => {
      const gated = loginGate;
      resetLoginGate();
      if (inModal && !gated) router.back();
      else router.replace(target);
    },
    [inModal, router],
  );
}

/** Closing the dialog without signing in: back to the page under it (home when there is none). */
export function useCloseAuthModal(): () => void {
  const router = useRouter();
  return useCallback(() => {
    resetLoginGate();
    if (window.history.length > 1) router.back();
    else router.replace("/");
  }, [router]);
}
