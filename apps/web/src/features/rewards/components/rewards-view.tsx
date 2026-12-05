"use client";

import { useTranslations } from "next-intl";
import { Crown } from "lucide-react";
import { REWARD_TIER_RULES, REWARD_TIERS, type RewardsSummary } from "@booking/shared";
import { Badge } from "@booking/ui/components/badge";
import { Button } from "@booking/ui/components/button";
import { Skeleton } from "@booking/ui/components/skeleton";
import { cn } from "@booking/ui/lib/utils";
import { BookingStatusBadge } from "@/features/bookings/components/booking-status-badge";
import { useFormat } from "@/features/hotels/format";
import { Link } from "@/i18n/navigation";
import { useMyRewards } from "../hooks";

/** The signed-in customer's tier, balance, progress and points history. */
export function RewardsStatus() {
  const t = useTranslations("rewards");
  const tc = useTranslations("common.actions");
  const { data, isPending, isError, refetch, isFetching } = useMyRewards();

  if (isPending) {
    return (
      <div className="space-y-4" role="status" aria-busy="true" aria-label={t("loading")}>
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }
  if (isError) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
        <p className="text-sm">{t("error")}</p>
        <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
          {isFetching ? t("retrying") : tc("retry")}
        </Button>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <TierCard rewards={data} />
      <History rewards={data} />
    </div>
  );
}

function TierCard({ rewards }: { rewards: RewardsSummary }) {
  const t = useTranslations("rewards");
  const points = useFormat().number;
  const { tier, nextTier, lifetimePoints } = rewards;
  const progress = nextTier
    ? Math.min(
        100,
        Math.round(
          ((lifetimePoints - REWARD_TIER_RULES[tier].minPoints) /
            (nextTier.minPoints - REWARD_TIER_RULES[tier].minPoints)) *
            100,
        ),
      )
    : 100;
  return (
    <section aria-labelledby="tier-heading" className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{t("tier")}</p>
          <h2 id="tier-heading" className="flex items-center gap-2 text-2xl font-semibold">
            <Crown aria-hidden className="size-6 text-primary" />
            {t(`tiers.${tier}`)}
          </h2>
          <p className="text-sm text-muted-foreground">{t("earnRate", { points: rewards.pointsPer100 })}</p>
        </div>
        <div className="text-right">
          <p className="text-sm text-muted-foreground">{t("balance")}</p>
          <p className="text-3xl font-semibold tabular-nums">{points(rewards.balance)}</p>
          <p className="text-sm text-muted-foreground">{t("pointValue")}</p>
        </div>
      </div>
      <div className="space-y-2">
        <progress
          className="block h-2 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary"
          aria-label={t("progress")}
          max={100}
          value={progress}
        />
        <p className="text-sm">
          {nextTier
            ? t("toNext", {
                points: points(nextTier.pointsToGo),
                tier: t(`tiers.${nextTier.tier}`),
                lifetime: points(lifetimePoints),
              })
            : t("topTier", { lifetime: points(lifetimePoints) })}
        </p>
      </div>
    </section>
  );
}

function History({ rewards }: { rewards: RewardsSummary }) {
  const t = useTranslations("rewards");
  const format = useFormat();
  return (
    <section aria-labelledby="history-heading" className="space-y-3">
      <h2 id="history-heading" className="text-lg font-semibold">
        {t("history")}
      </h2>
      {rewards.history.length === 0 ? (
        <div className="space-y-3 rounded-xl border p-6 text-center">
          <p className="text-sm text-muted-foreground">{t("empty")}</p>
          <Button asChild variant="outline">
            <Link href="/hotels">{t("findStays")}</Link>
          </Button>
        </div>
      ) : (
        <ul className="divide-y rounded-xl border">
          {rewards.history.map((item) => (
            <li key={item.code} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="space-y-1">
                <Link href={`/account/bookings/${item.code}`} className="font-medium hover:underline">
                  {item.hotelName}
                </Link>
                <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <span className="tabular-nums">{format.dateRange(item.checkIn, item.checkOut)}</span>
                  <BookingStatusBadge status={item.status} />
                </p>
              </div>
              <div className="space-y-0.5 text-right text-sm tabular-nums">
                {item.pointsEarned > 0 && (
                  <p className="font-medium text-primary">{t("earned", { points: format.number(item.pointsEarned) })}</p>
                )}
                {item.pointsRedeemed > 0 && (
                  <p
                    className={cn(
                      ["CANCELLED", "EXPIRED"].includes(item.status) && "text-muted-foreground line-through",
                    )}
                  >
                    {t("redeemed", { points: format.number(item.pointsRedeemed) })}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** How the program works — shown to everyone, signed in or not. */
export function RewardsTiers() {
  const t = useTranslations("rewards");
  const points = useFormat().number;
  return (
    <ul className="grid gap-4 sm:grid-cols-3">
      {REWARD_TIERS.map((tier) => (
        <li key={tier} className="space-y-2 rounded-xl border p-4">
          <p className="flex items-center gap-2 font-semibold">
            {t(`tiers.${tier}`)}
            {tier === "GOLD" && <Badge variant="secondary">{t("top")}</Badge>}
          </p>
          <p className="text-sm text-muted-foreground">
            {REWARD_TIER_RULES[tier].minPoints === 0
              ? t("startsNow")
              : t("reach", { points: points(REWARD_TIER_RULES[tier].minPoints) })}
          </p>
          <p className="text-sm">{t("rate", { points: REWARD_TIER_RULES[tier].pointsPer100 })}</p>
        </li>
      ))}
    </ul>
  );
}
