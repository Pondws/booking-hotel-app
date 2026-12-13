"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";
import { Search } from "lucide-react";
import { SidebarInput, SidebarMenuButton, useSidebar } from "@booking/ui/components/sidebar";
import { serializeListParams } from "../list-params";

/**
 * Sidebar search: a booking code, guest name or email → the bookings list filtered by it (the list's own `q`).
 * Collapsed to icons, a search button expands the sidebar and focuses the box.
 */
export function BookingQuickSearch({ onSearch }: { onSearch?: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const { setOpen } = useSidebar();

  return (
    <>
      <form
        role="search"
        className="relative min-w-0 flex-1 group-data-[collapsible=icon]:hidden"
        onSubmit={(e) => {
          e.preventDefault();
          const q = inputRef.current?.value.trim() ?? "";
          if (!q) return;
          router.push(`/bookings${serializeListParams({ q })}`);
          e.currentTarget.reset();
          onSearch?.();
        }}
      >
        <label htmlFor="booking-quick-search" className="sr-only">
          ค้นหาการจอง
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <SidebarInput
          ref={inputRef}
          id="booking-quick-search"
          type="search"
          placeholder="ค้นหาการจอง…"
          title="รหัสการจอง ชื่อ หรืออีเมลผู้เข้าพัก แล้วกด Enter"
          className="pl-8"
        />
      </form>
      <SidebarMenuButton
        tooltip="ค้นหาการจอง"
        className="hidden justify-center group-data-[collapsible=icon]:flex"
        onClick={() => {
          setOpen(true);
          // Focus once the box is visible again (it is display:none while collapsed)
          requestAnimationFrame(() => inputRef.current?.focus());
        }}
      >
        <Search aria-hidden />
        <span className="sr-only">ค้นหาการจอง</span>
      </SidebarMenuButton>
    </>
  );
}
