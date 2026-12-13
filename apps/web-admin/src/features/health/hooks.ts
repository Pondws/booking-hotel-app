"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchHealth } from "./api";

export const healthKeys = {
  all: ["health"] as const,
};

export function useHealth() {
  // Re-checked every minute: the sidebar warns only while the API or DB is down, so it must notice recovery too
  return useQuery({ queryKey: healthKeys.all, queryFn: fetchHealth, refetchInterval: 60_000 });
}
