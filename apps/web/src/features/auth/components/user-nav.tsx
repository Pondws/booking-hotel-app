"use client";

import { useTranslations } from "next-intl";
import { CalendarCheck, ChevronDown, Crown, Heart, KeyRound, LogOut, UserRound, type LucideIcon } from "lucide-react";
import { Button, buttonVariants } from "@booking/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@booking/ui/components/dropdown-menu";
import { Link, useRouter } from "@/i18n/navigation";
import { rememberReturnPath } from "../auth-navigation";
import { useLogout, useMe } from "../hooks";
import { markExplicitLogout, resetExplicitLogout } from "../logout-intent";

type MenuLink = {
  href: string;
  icon: LucideIcon;
  label: "account" | "myBookings" | "wishlist" | "rewards" | "profile";
};

const MENU: MenuLink[] = [
  { href: "/account", icon: UserRound, label: "account" },
  { href: "/account/bookings", icon: CalendarCheck, label: "myBookings" },
  { href: "/wishlist", icon: Heart, label: "wishlist" },
  { href: "/rewards", icon: Crown, label: "rewards" },
  { href: "/account/security", icon: KeyRound, label: "profile" },
];

export function UserNav() {
  const t = useTranslations("common.userNav");
  const router = useRouter();
  const { data: user, isPending } = useMe();
  const logout = useLogout();

  // Login / register stay visible until `me` says otherwise (also while it loads or the API is down).
  // Opening one while actually signed in just closes it again (the forms leave once `me` arrives).
  if (isPending || !user) {
    return (
      <nav aria-label={t("label")} className="flex items-center gap-2">
        {/* Opens as a dialog over this page (app/[locale]/@modal); remembered for the Google sign-in return */}
        <Link
          href="/login"
          onClick={rememberReturnPath}
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          {t("login")}
        </Link>
        <Link href="/register" onClick={rememberReturnPath} className={buttonVariants({ size: "sm" })}>
          {t("register")}
        </Link>
      </nav>
    );
  }

  const onLogout = () => {
    markExplicitLogout();
    // On a protected page RequireAuth already redirects to "/"; this covers public pages
    // (same target, so the two never race to different places).
    logout.mutate(undefined, {
      onSuccess: () => router.replace("/"),
      onError: resetExplicitLogout,
    });
  };

  // Everything account-related lives in one menu, so the header stays logo + nav + one button
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" aria-label={t("accountOf", { name: user.name })} className="gap-2">
          <span
            aria-hidden
            className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground uppercase"
          >
            {user.name.trim().charAt(0) || "?"}
          </span>
          <span className="hidden max-w-32 truncate lg:inline">{user.name}</span>
          <ChevronDown aria-hidden className="size-4 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="space-y-0.5 font-normal">
          <span className="block truncate font-medium">{user.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {MENU.map(({ href, icon: Icon, label }) => (
          <DropdownMenuItem key={href} asChild>
            <Link href={href}>
              <Icon aria-hidden />
              {t(label)}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" disabled={logout.isPending} onSelect={onLogout}>
          <LogOut aria-hidden />
          {t("logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
