"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { POINTS_MIN_REDEEM, maxRedeemablePoints } from "@booking/shared";
import { Button } from "@booking/ui/components/button";
import { Input } from "@booking/ui/components/input";
import { Label } from "@booking/ui/components/label";
import { useFormat } from "@/features/hotels/format";
import { useMyRewards } from "@/features/rewards/hooks";
import { usePathname, useRouter } from "@/i18n/navigation";

type Props = {
  /** Points in the URL (`points`); 0 = none. */
  current: number;
  /** The quote's price after deals; undefined while it loads or the room is gone. */
  total: number | undefined;
};

/** "Use points" box on /book. The amount lives in the URL so the hold sends it; the API re-checks everything. */
export function PointsForm({ current, total }: Props) {
  const t = useTranslations("bookings.points");
  const fmt = useFormat().number;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rewards = useMyRewards();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!rewards.data || total === undefined) return null;
  const { balance } = rewards.data;
  if (balance <= 0 && current === 0) return null;
  const max = maxRedeemablePoints(balance, total);

  const setPoints = (points: number) => {
    const sp = new URLSearchParams(searchParams.toString());
    if (points === 0) sp.delete("points");
    else sp.set("points", String(points));
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  };

  if (current > 0) {
    const tooMany = current > max;
    return (
      <div className="space-y-1 rounded-md border p-3 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span>
            {t.rich("using", {
              points: fmt(current),
              b: (chunks) => <span className="font-medium tabular-nums">{chunks}</span>,
            })}
          </span>
          <Button type="button" variant="link" size="sm" className="h-auto px-0" onClick={() => setPoints(0)}>
            {t("remove")}
          </Button>
        </div>
        {tooMany && (
          <p role="alert" className="text-destructive">
            {t("tooMany", { max: fmt(max) })}
          </p>
        )}
      </div>
    );
  }

  if (max === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {t("notEnough", { balance: fmt(balance), min: fmt(POINTS_MIN_REDEEM) })}
      </p>
    );
  }

  return (
    <form
      noValidate
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        const n = Number(value);
        if (!Number.isInteger(n) || n < POINTS_MIN_REDEEM || n > max) {
          setError(t("invalid", { min: fmt(POINTS_MIN_REDEEM), max: fmt(max) }));
          return;
        }
        setError(null);
        setValue("");
        setPoints(n);
      }}
    >
      <Label htmlFor="points">{t("label")}</Label>
      <p id="points-hint" className="text-sm text-muted-foreground">
        {t("hint", { balance: fmt(balance), max: fmt(max) })}
      </p>
      <div className="flex gap-2">
        <Input
          id="points"
          type="number"
          inputMode="numeric"
          min={POINTS_MIN_REDEEM}
          max={max}
          value={value}
          aria-invalid={error !== null}
          aria-describedby={error ? "points-hint points-error" : "points-hint"}
          onChange={(event) => setValue(event.target.value)}
        />
        <Button type="button" variant="ghost" onClick={() => setValue(String(max))}>
          {t("max")}
        </Button>
        <Button type="submit" variant="outline">
          {t("apply")}
        </Button>
      </div>
      {error && (
        <p id="points-error" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
