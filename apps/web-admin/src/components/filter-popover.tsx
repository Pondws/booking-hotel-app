"use client";

import type { ComponentProps, ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Badge } from "@booking/ui/components/badge";
import { Button } from "@booking/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@booking/ui/components/dialog";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@booking/ui/components/popover";
import { useMediaQuery } from "@booking/ui/hooks/use-media-query";

/** Tailwind `lg` — the desktop layout. */
const DESKTOP_QUERY = "(min-width: 64rem)";

function FilterButton({ activeCount, ...props }: { activeCount: number } & ComponentProps<typeof Button>) {
  return (
    <Button type="button" variant="outline" {...props}>
      <SlidersHorizontal className="size-4" aria-hidden />
      ตัวกรอง
      {activeCount > 0 && (
        <Badge className="ml-0.5 h-5 min-w-5 rounded-full px-1.5 tabular-nums">
          {activeCount}
          <span className="sr-only"> รายการที่ใช้อยู่</span>
        </Badge>
      )}
    </Button>
  );
}

/**
 * The list's filters (search stays outside). Below desktop (lg) they always sit behind a "ตัวกรอง" button that
 * opens a modal; on desktop they show `inline` in the toolbar, or behind the same button as a popover (lists with
 * 3+ filters). Each filter applies as soon as it changes (the URL holds it); the badge counts the active ones.
 * Give controls a responsive width (e.g. `w-full lg:w-40`) so they fill the modal.
 */
export function FilterPopover({
  activeCount,
  onClear,
  inline = false,
  children,
}: {
  activeCount: number;
  /** Resets every filter in the panel (not the search or the sort). */
  onClear: () => void;
  /** On desktop, show the fields in the toolbar instead of behind the button. */
  inline?: boolean;
  /** The filter fields (Label + control each). */
  children: ReactNode;
}) {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const clearButton = (
    <Button type="button" variant="ghost" size="sm" disabled={activeCount === 0} onClick={onClear}>
      ล้างตัวกรอง
    </Button>
  );

  if (desktop && inline) return <>{children}</>;

  if (desktop) {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <FilterButton activeCount={activeCount} />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80 space-y-4">
          <PopoverTitle className="text-sm font-medium">ตัวกรอง</PopoverTitle>
          <div className="space-y-4">{children}</div>
          <div className="flex justify-end border-t pt-3">{clearButton}</div>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <FilterButton activeCount={activeCount} />
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>ตัวกรอง</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">{children}</div>
        <DialogFooter className="border-t pt-4">
          {clearButton}
          <DialogClose asChild>
            <Button type="button">เสร็จสิ้น</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
