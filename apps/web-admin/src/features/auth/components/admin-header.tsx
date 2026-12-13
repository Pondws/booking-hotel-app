"use client";

import Link from "next/link";
import { LogOut } from "lucide-react";
import type { Role } from "@booking/shared";
import { Button } from "@booking/ui/components/button";
import { useLogout, useMe } from "../hooks";
import { markExplicitLogout, resetExplicitLogout } from "../logout-intent";

const ROLE_LABELS: Record<Role, string> = { ADMIN: "ผู้ดูแลระบบ", STAFF: "พนักงาน", CUSTOMER: "ลูกค้า" };

/** Signed-in user (initial, name → their account page, role) and Log out — in the admin shell's sidebar footer. */
export function AdminUserBlock({ onNavigate }: { onNavigate?: () => void }) {
  const { data: user } = useMe();
  const logout = useLogout();

  if (!user) return null;
  return (
    <div className="flex items-center gap-2">
      <Link
        href="/account"
        onClick={onNavigate}
        title="บัญชีของฉัน"
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md p-1.5 group-data-[collapsible=icon]:p-0 transition-colors duration-200 hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none"
      >
        <span
          aria-hidden
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-sm font-semibold text-sidebar-accent-foreground"
        >
          {user.name.trim().charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
          <span className="block truncate text-sm font-medium text-sidebar-accent-foreground">{user.name}</span>
          <span className="block truncate text-xs text-sidebar-foreground/80">{ROLE_LABELS[user.role]}</span>
        </span>
      </Link>
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 text-sidebar-foreground group-data-[collapsible=icon]:hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-ring"
        aria-label={logout.isPending ? "กำลังออกจากระบบ…" : "ออกจากระบบ"}
        title="ออกจากระบบ"
        disabled={logout.isPending}
        onClick={() => {
          markExplicitLogout();
          // Navigation is handled by RequireAuth: this component unmounts once `me` is cleared
          logout.mutate(undefined, { onError: resetExplicitLogout });
        }}
      >
        <LogOut className="size-4" aria-hidden />
      </Button>
    </div>
  );
}
