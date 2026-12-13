"use client";

import { TriangleAlert } from "lucide-react";
import { useHealth } from "../hooks";

/**
 * Speaks up only when something is wrong: staff don't need a permanent "API online" badge, but they do need to
 * know why saves are failing. Healthy or still checking → nothing.
 */
export function ApiStatus() {
  const { data, isError } = useHealth();
  const message = isError ? "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้" : data && !data.db ? "ฐานข้อมูลไม่พร้อมใช้งาน" : null;
  if (!message) return null;
  return (
    <p
      role="status"
      className="flex items-center gap-2 rounded-md bg-destructive px-3 py-2 text-xs font-medium text-white"
    >
      <TriangleAlert className="size-4 shrink-0" aria-hidden />
      {message}
    </p>
  );
}
