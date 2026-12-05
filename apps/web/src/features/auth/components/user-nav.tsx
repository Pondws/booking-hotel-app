"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarCheck, LogOut, UserRound } from "lucide-react";
import { Button, buttonVariants } from "@booking/ui/components/button";
import { rememberReturnPath } from "../auth-navigation";
import { useLogout, useMe } from "../hooks";
import { markExplicitLogout, resetExplicitLogout } from "../logout-intent";

export function UserNav() {
  const router = useRouter();
  const { data: user, isPending } = useMe();
  const logout = useLogout();

  // Login / register stay visible until `me` says otherwise (also while it loads or the API is down).
  // Opening one while actually signed in just closes it again (the forms leave once `me` arrives).
  if (isPending || !user) {
    return (
      <nav aria-label="บัญชีผู้ใช้" className="flex items-center gap-2">
        {/* Opens as a dialog over this page (app/@modal); remembered for the Google sign-in return */}
        <Link
          href="/login"
          onClick={rememberReturnPath}
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          เข้าสู่ระบบ
        </Link>
        <Link href="/register" onClick={rememberReturnPath} className={buttonVariants({ size: "sm" })}>
          สมัครสมาชิก
        </Link>
      </nav>
    );
  }

  return (
    <nav aria-label="บัญชีผู้ใช้" className="flex items-center gap-1">
      <Link
        href="/account/bookings"
        aria-label="การจองของฉัน"
        className={buttonVariants({ variant: "ghost", size: "sm" })}
      >
        <CalendarCheck aria-hidden className="size-4" />
        <span className="hidden lg:inline">การจองของฉัน</span>
      </Link>
      <Link
        href="/account"
        aria-label={`บัญชีของ ${user.name}`}
        className={buttonVariants({ variant: "ghost", size: "sm" })}
      >
        <UserRound aria-hidden className="size-4" />
        <span className="hidden max-w-32 truncate xl:inline">{user.name}</span>
      </Link>
      <Button
        variant="outline"
        size="sm"
        aria-label="ออกจากระบบ"
        disabled={logout.isPending}
        onClick={() => {
          markExplicitLogout();
          // On a protected page RequireAuth already redirects to "/"; this covers public pages
          // (same target, so the two never race to different places).
          logout.mutate(undefined, {
            onSuccess: () => router.replace("/"),
            onError: resetExplicitLogout,
          });
        }}
      >
        <LogOut aria-hidden className="size-4" />
        <span className="hidden lg:inline">ออกจากระบบ</span>
      </Button>
    </nav>
  );
}
