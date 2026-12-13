"use client";

import { useTranslations } from "next-intl";
import { Pencil } from "lucide-react";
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

/** `/account`: personal details. Bookings, wishlist, rewards… are reached from the header's account menu. */
export function AccountDetails() {
  const t = useTranslations("auth");
  const { data: user } = useMe();
  if (!user) return null;
  return (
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
  );
}
