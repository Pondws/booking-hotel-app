"use client";

import { useTranslations } from "next-intl";
import { CalendarCheck, ChevronRight, Crown, Heart, KeyRound, Pencil, type LucideIcon } from "lucide-react";
import { buttonVariants } from "@booking/ui/components/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@booking/ui/components/card";
import { Link } from "@/i18n/navigation";
import { useMe } from "../hooks";

type Tile = { href: string; icon: LucideIcon; key: "bookings" | "wishlist" | "security" | "rewards" };

// Booking.com / Expedia-style account hub
const TILES: Tile[] = [
  { href: "/account/bookings", icon: CalendarCheck, key: "bookings" },
  { href: "/wishlist", icon: Heart, key: "wishlist" },
  { href: "/account/security", icon: KeyRound, key: "security" },
  { href: "/rewards", icon: Crown, key: "rewards" },
];

export function AccountDetails() {
  const t = useTranslations("auth");
  const { data: user } = useMe();
  if (!user) return null;
  return (
    <div className="space-y-6">
      <Card className="rounded-xl">
        <CardHeader>
          <CardTitle className="text-xl">
            <h1>{t("account.hello", { name: user.name })}</h1>
          </CardTitle>
          <CardDescription>{t("account.details")}</CardDescription>
          {/* Details are read-only here; editing lives with the password form */}
          <CardAction>
            <Link
              href="/account/security"
              aria-label={t("account.editLabel")}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Pencil aria-hidden className="size-4" />
              {t("account.edit")}
            </Link>
          </CardAction>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-[6rem_1fr] gap-y-3 text-sm">
            <dt className="text-muted-foreground">{t("fields.name")}</dt>
            <dd>{user.name}</dd>
            <dt className="text-muted-foreground">{t("fields.email")}</dt>
            <dd className="break-all">{user.email}</dd>
            <dt className="text-muted-foreground">{t("fields.phone")}</dt>
            <dd>{user.phone ?? "—"}</dd>
          </dl>
        </CardContent>
      </Card>

      <nav aria-label={t("account.menu")}>
        <ul className="grid gap-3 sm:grid-cols-2">
          {TILES.map(({ href, icon: Icon, key }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex h-full items-center gap-3 rounded-xl border bg-card p-4 outline-none transition-shadow hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  <Icon aria-hidden className="size-5" />
                </span>
                <span className="min-w-0 flex-1 space-y-0.5">
                  <span className="flex items-center gap-2 font-medium">{t(`account.${key}Title`)}</span>
                  <span className="block text-sm text-muted-foreground">{t(`account.${key}Body`)}</span>
                </span>
                <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
