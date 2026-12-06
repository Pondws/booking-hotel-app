"use client";

import { useEffect, useEffectEvent } from "react";

/**
 * Runs `onLeave` when the page is left. With `cacheComponents` Next keeps visited pages mounted but hidden
 * (React Activity) — their state survives, so without this a create form would reopen with the last values
 * and a finished save. Hiding runs effect cleanups, so this resets while the page is out of sight.
 */
export function useResetOnLeave(onLeave: () => void) {
  const leave = useEffectEvent(onLeave);
  useEffect(() => () => leave(), []);
}
