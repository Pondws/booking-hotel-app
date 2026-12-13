"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Hotel, Menu, X } from "lucide-react";
import { Button } from "@booking/ui/components/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@booking/ui/components/sheet";
import { cn } from "@booking/ui/lib/utils";
import { AdminUserBlock } from "@/features/auth/components/admin-header";
import { useMe } from "@/features/auth/hooks";
import { ApiStatus } from "@/features/health/components/api-status";
import { NAV_GROUPS } from "./nav-items";

const FOCUS_RING = "focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none";
const SIDEBAR_ICON_BUTTON =
  "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-ring";

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link href="/" onClick={onNavigate} className={cn("flex items-center gap-2.5 rounded-md", FOCUS_RING)}>
      <span className="flex size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
        <Hotel className="size-4" aria-hidden />
      </span>
      <span className="leading-tight">
        <span className="block font-heading text-base font-semibold text-sidebar-accent-foreground">
          ระบบจัดการโรงแรม
        </span>
        <span className="block text-xs text-sidebar-foreground/80">หลังบ้าน</span>
      </span>
    </Link>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { data: me } = useMe();
  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.roles || (me != null && item.roles.includes(me.role))),
  })).filter((group) => group.items.length > 0);

  return (
    <div className="space-y-5">
      {groups.map((group, index) => (
        <div key={group.label ?? index} className="space-y-1">
          {group.label && (
            <p className="px-3 pb-1 text-xs font-medium tracking-wide text-sidebar-foreground/70">{group.label}</p>
          )}
          <ul className="space-y-0.5">
            {group.items.map(({ href, label, icon: Icon }) => {
              const active = isActive(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-200",
                      "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      FOCUS_RING,
                      active &&
                        "bg-sidebar-accent text-sidebar-accent-foreground before:absolute before:inset-y-1.5 before:left-0 before:w-1 before:rounded-full before:bg-sidebar-primary",
                    )}
                  >
                    <Icon className={cn("size-4 shrink-0", active && "text-sidebar-primary")} aria-hidden />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function SidebarFooter({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="space-y-3 border-t border-sidebar-border p-3">
      <ApiStatus />
      <AdminUserBlock onNavigate={onNavigate} />
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  // The drawer is portaled: close it when the window widens to the fixed-sidebar layout (Tailwind md)
  useEffect(() => {
    const md = window.matchMedia("(min-width: 48rem)");
    const onChange = () => {
      if (md.matches) setMenuOpen(false);
    };
    md.addEventListener("change", onChange);
    return () => md.removeEventListener("change", onChange);
  }, []);

  return (
    <div className="flex min-h-full flex-1 flex-col md:flex-row">
      <a
        href="#content"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        ข้ามไปที่เนื้อหา
      </a>

      {/* md+: fixed sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:sticky md:top-0 md:flex md:h-screen">
        <div className="px-4 py-5">
          <Brand />
        </div>
        <nav aria-label="เมนูหลัก" className="flex-1 overflow-y-auto px-3 pb-4">
          <NavLinks />
        </nav>
        <SidebarFooter />
      </aside>

      {/* below md: no top bar (the page gets the full height) — a floating menu button at the bottom left, in
          thumb reach, opens the sidebar as a drawer from the left. #content reserves room for it at the bottom. */}
      <div className="md:hidden">
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <Button
              size="icon"
              className={cn(
                "fixed bottom-4 left-4 z-40 size-12 rounded-full bg-sidebar text-sidebar-foreground shadow-lg",
                "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-ring",
                "mb-[env(safe-area-inset-bottom)]",
              )}
              aria-label="เปิดเมนู"
            >
              <Menu className="size-5" aria-hidden />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            showCloseButton={false}
            aria-describedby={undefined}
            className="w-72 max-w-[85vw] gap-0 border-sidebar-border bg-sidebar text-sidebar-foreground"
          >
            <SheetTitle className="sr-only">เมนูหลัก</SheetTitle>
            <div className="flex items-center justify-between gap-2 py-4 pr-2 pl-4">
              <Brand onNavigate={closeMenu} />
              <SheetClose asChild>
                <Button variant="ghost" size="icon" className={SIDEBAR_ICON_BUTTON} aria-label="ปิดเมนู">
                  <X className="size-5" aria-hidden />
                </Button>
              </SheetClose>
            </div>
            <nav aria-label="เมนูหลัก" className="flex-1 overflow-y-auto px-3 pb-4">
              <NavLinks onNavigate={closeMenu} />
            </nav>
            <SidebarFooter onNavigate={closeMenu} />
          </SheetContent>
        </Sheet>
      </div>

      <div id="content" tabIndex={-1} className="flex min-w-0 flex-1 flex-col pb-20 focus:outline-none md:pb-0">
        {children}
      </div>
    </div>
  );
}
