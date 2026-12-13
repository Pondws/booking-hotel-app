"use client";

import { useSyncExternalStore } from "react";

/** Tailwind `lg` — the desktop layout. */
export const DESKTOP_QUERY = "(min-width: 64rem)";

/** Whether a CSS media query matches; `false` on the server (admin pages render behind RequireAuth anyway). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
