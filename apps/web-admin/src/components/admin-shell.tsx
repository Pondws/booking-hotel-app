"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Hotel, Menu, X } from "lucide-react";
import { Button } from "@booking/ui/components/button";
import { cn } from "@booking/ui/lib/utils";
import { AdminUserBlock } from "@/features/auth/components/admin-header";
import { useMe } from "@/features/auth/hooks";
import { ApiStatus } from "@/features/health/components/api-status";
import { NAV_GROUPS } from "./nav-items";

const FOCUS_RING = "focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none";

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
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeMenu = () => setMenuOpen(false);

  // Escape closes the open menu and returns focus to its toggle (disclosure pattern)
  function onMobileKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Escape" || !menuOpen) return;
    setMenuOpen(false);
    toggleRef.current?.focus();
  }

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

      {/* below md: top bar + toggleable menu (not sticky: form pages pin their own header to the top) */}
      <div
        className="bg-sidebar text-sidebar-foreground md:hidden"
        onKeyDown={onMobileKeyDown}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-2.5">
          <Brand onNavigate={closeMenu} />
          <Button
            ref={toggleRef}
            variant="ghost"
            size="icon"
            className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-ring"
            aria-label={menuOpen ? "ปิดเมนู" : "เปิดเมนู"}
            aria-expanded={menuOpen}
            aria-controls="admin-mobile-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </Button>
        </div>
        {menuOpen && (
          <div id="admin-mobile-nav" className="border-t border-sidebar-border">
            <nav aria-label="เมนูหลัก" className="px-3 py-3">
              <NavLinks onNavigate={closeMenu} />
            </nav>
            <SidebarFooter onNavigate={closeMenu} />
          </div>
        )}
      </div>

      <div id="content" tabIndex={-1} className="flex min-w-0 flex-1 flex-col focus:outline-none">
        {children}
      </div>
    </div>
  );
}
