"use client";

import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@booking/ui/components/input";
import { serializeListParams } from "../list-params";

/** Mobile top bar search: a booking code, guest name or email → the bookings list filtered by it (its own `q`). */
export function BookingQuickSearch() {
  const router = useRouter();

  return (
    <form
      role="search"
      className="relative min-w-0 flex-1"
      onSubmit={(e) => {
        e.preventDefault();
        const value = new FormData(e.currentTarget).get("q");
        const q = typeof value === "string" ? value.trim() : "";
        if (!q) return;
        router.push(`/bookings${serializeListParams({ q })}`);
        e.currentTarget.reset();
      }}
    >
      <label htmlFor="booking-quick-search" className="sr-only">
        ค้นหาการจอง
      </label>
      <Search
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        id="booking-quick-search"
        name="q"
        type="search"
        enterKeyHint="search"
        placeholder="ค้นหาการจอง…"
        title="รหัสการจอง ชื่อ หรืออีเมลผู้เข้าพัก แล้วกด Enter"
        className="h-9 bg-background pl-8 text-foreground"
      />
    </form>
  );
}
