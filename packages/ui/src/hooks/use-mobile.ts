"use client"

import { useMediaQuery } from "@booking/ui/hooks/use-media-query"

/** Below Tailwind `md` (48rem = 768px): the sidebar becomes a drawer. */
export function useIsMobile(): boolean {
  return useMediaQuery("(max-width: 47.99rem)")
}
