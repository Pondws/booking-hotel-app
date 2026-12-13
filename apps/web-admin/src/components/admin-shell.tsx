"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Hotel } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@booking/ui/components/sidebar";
import { cn } from "@booking/ui/lib/utils";
import { AdminUserBlock } from "@/features/auth/components/admin-header";
import { useMe } from "@/features/auth/hooks";
import { BookingQuickSearch } from "@/features/bookings/components/booking-quick-search";
import { ApiStatus } from "@/features/health/components/api-status";
import { NAV_GROUPS } from "./nav-items";

/** Written by SidebarProvider whenever the desktop sidebar is expanded / collapsed. */
const SIDEBAR_COOKIE = "sidebar_state";

const TRIGGER_CLASS =
  "size-8 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-ring";

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Closes the mobile drawer after a link is followed (no-op on desktop). */
function useCloseMobile() {
  const { isMobile, setOpenMobile } = useSidebar();
  return () => {
    if (isMobile) setOpenMobile(false);
  };
}

function BrandMark() {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
      <Hotel className="size-4" aria-hidden />
    </span>
  );
}

function Brand() {
  const closeMobile = useCloseMobile();
  return (
    <Link
      href="/"
      onClick={closeMobile}
      className="flex min-w-0 items-center gap-2.5 rounded-md focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none"
    >
      <BrandMark />
      <span className="min-w-0 leading-tight">
        <span className="block truncate font-heading text-base font-semibold text-sidebar-accent-foreground">
          ระบบจัดการโรงแรม
        </span>
        <span className="block text-xs text-sidebar-foreground/80">หลังบ้าน</span>
      </span>
    </Link>
  );
}

function NavLinks() {
  const pathname = usePathname();
  const closeMobile = useCloseMobile();
  const { data: me } = useMe();
  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.roles || (me != null && item.roles.includes(me.role))),
  })).filter((group) => group.items.length > 0);

  return groups.map((group, index) => (
    <SidebarGroup key={group.label ?? index}>
      {group.label && <SidebarGroupLabel>{group.label}</SidebarGroupLabel>}
      <SidebarGroupContent>
        <SidebarMenu>
          {group.items.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <SidebarMenuItem key={href}>
                <SidebarMenuButton asChild isActive={active} tooltip={label}>
                  <Link href={href} onClick={closeMobile} aria-current={active ? "page" : undefined}>
                    <Icon className={cn(active && "text-sidebar-primary")} aria-hidden />
                    <span>{label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  ));
}

function AdminSidebar() {
  const closeMobile = useCloseMobile();
  return (
    <Sidebar collapsible="icon">
      {/* Expanded: brand + collapse button. Collapsed to icons: only the expand button. */}
      <SidebarHeader className="flex-row items-center justify-between gap-2 px-3 py-4 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-2">
        <div className="min-w-0 group-data-[collapsible=icon]:hidden">
          <Brand />
        </div>
        <SidebarTrigger className={TRIGGER_CLASS} />
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="เมนูหลัก">
          <NavLinks />
        </nav>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border">
        <div className="group-data-[collapsible=icon]:hidden">
          <ApiStatus />
        </div>
        <AdminUserBlock onNavigate={closeMobile} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function readSidebarCookie(): boolean {
  // The shell renders only on the client (RequireAuth waits for the session), so `document` is there
  const match = document.cookie.match(new RegExp(`(?:^|; )${SIDEBAR_COOKIE}=(true|false)`));
  return match?.[1] !== "false";
}

/**
 * shadcn Sidebar: on desktop (md+) it collapses to an icon rail (the button in its header, the rail on its edge or
 * Ctrl/⌘+B) and remembers that in a cookie; below md it is a drawer opened from the slim top bar.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const [defaultOpen] = useState(readSidebarCookie);

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <a
        href="#content"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        ข้ามไปที่เนื้อหา
      </a>

      <AdminSidebar />

      {/* SidebarInset's layout without its <main>: every page renders its own */}
      <div className="relative flex w-full min-w-0 flex-1 flex-col bg-background">
        {/* below md only: menu button + booking search (no brand — the "ภาพรวม" link goes home).
            Not sticky: form pages pin their own header to the top. */}
        <div className="flex items-center gap-2 bg-sidebar px-2 py-2.5 text-sidebar-foreground md:hidden">
          <SidebarTrigger className={TRIGGER_CLASS} />
          <BookingQuickSearch />
        </div>
        <div id="content" tabIndex={-1} className="flex min-w-0 flex-1 flex-col focus:outline-none">
          {children}
        </div>
      </div>
    </SidebarProvider>
  );
}
