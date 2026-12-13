"use client";

import type { ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Badge } from "@booking/ui/components/badge";
import { Button } from "@booking/ui/components/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@booking/ui/components/popover";

/**
 * "ตัวกรอง" button for a list with more filters than fit in a row (search stays outside). Each filter applies
 * as soon as it changes (the URL holds it); the badge counts the active ones.
 */
export function FilterPopover({
  activeCount,
  onClear,
  children,
}: {
  activeCount: number;
  /** Resets every filter in the panel (not the search or the sort). */
  onClear: () => void;
  /** The filter fields (Label + control each). */
  children: ReactNode;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline">
          <SlidersHorizontal className="size-4" aria-hidden />
          ตัวกรอง
          {activeCount > 0 && (
            <Badge className="ml-0.5 h-5 min-w-5 rounded-full px-1.5 tabular-nums">
              {activeCount}
              <span className="sr-only"> รายการที่ใช้อยู่</span>
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 space-y-4">
        <PopoverTitle className="text-sm font-medium">ตัวกรอง</PopoverTitle>
        <div className="space-y-4">{children}</div>
        <div className="flex justify-end border-t pt-3">
          <Button type="button" variant="ghost" size="sm" disabled={activeCount === 0} onClick={onClear}>
            ล้างตัวกรอง
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
