"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Ticket } from "lucide-react";
import type { Deal } from "@booking/shared";
import { Badge } from "@booking/ui/components/badge";
import { Button } from "@booking/ui/components/button";
import { Skeleton } from "@booking/ui/components/skeleton";
import { RatingLine } from "@/features/hotels/components/hotel-card";
import { useFormat } from "@/features/hotels/format";
import { Link } from "@/i18n/navigation";
import { useDeals } from "../hooks";

type DealTerms = Pick<Deal, "minNights" | "minDaysAhead" | "maxDaysAhead" | "validUntil">;

/** The conditions in one line, e.g. "Book 30 days or more ahead · Stay 4 nights or more". */
function useDealConditions(): (deal: DealTerms) => string {
  const t = useTranslations("deals.conditions");
  const format = useFormat();
  return (deal) => {
    const parts: string[] = [];
    if (deal.minDaysAhead !== null) parts.push(t("minDaysAhead", { days: deal.minDaysAhead }));
    if (deal.maxDaysAhead !== null) parts.push(t("maxDaysAhead", { days: deal.maxDaysAhead }));
    if (deal.minNights > 1) parts.push(t("minNights", { nights: deal.minNights }));
    if (deal.validUntil !== null) parts.push(t("validUntil", { date: format.date(deal.validUntil) }));
    return parts.length > 0 ? parts.join(" · ") : t("any");
  };
}

const GRID = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";

/** `/deals`: every bookable deal, best first, with the before/after "from" price. */
export function DealList() {
  const t = useTranslations("deals");
  const tc = useTranslations("common.actions");
  const { data, isPending, isError, refetch, isFetching } = useDeals();

  if (isPending) {
    return (
      <div className={GRID} role="status" aria-busy="true" aria-label={t("loading")}>
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-80 w-full rounded-xl" />
        ))}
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

  if (data.length === 0) {
    return (
      <div className="space-y-3 rounded-xl border p-6 text-center">
        <p className="font-medium">{t("empty")}</p>
        <p className="text-sm text-muted-foreground">{t("emptyHint")}</p>
        <Button asChild variant="outline">
          <Link href="/hotels">{t("findStays")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <ul className={GRID}>
      {data.map((deal, i) => (
        <li key={deal.id}>
          <DealCard deal={deal} priority={i < 3} />
        </li>
      ))}
    </ul>
  );
}

function DealCard({ deal, priority }: { deal: Deal; priority: boolean }) {
  const t = useTranslations("deals");
  const format = useFormat();
  const conditions = useDealConditions();
  const { hotel } = deal;
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border bg-card">
      <Link
        href={`/hotels/${encodeURIComponent(hotel.slug)}`}
        className="relative block aspect-video bg-muted outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {hotel.coverImage && (
          <Image
            src={hotel.coverImage.url}
            alt={hotel.coverImage.alt ?? hotel.name}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        )}
        <Badge className="absolute top-3 left-3 text-sm">{t("percentOff", { percent: deal.percentOff })}</Badge>
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-primary">{t(`types.${deal.type}`)}</p>
          <h2 className="font-semibold">
            <Link href={`/hotels/${encodeURIComponent(hotel.slug)}`} className="hover:underline">
              {hotel.name}
            </Link>
          </h2>
          <p className="text-sm text-muted-foreground">{hotel.city}</p>
          <RatingLine ratingAvg={hotel.ratingAvg} reviewCount={hotel.reviewCount} />
        </div>
        <div className="space-y-1 text-sm">
          <p className="font-medium">{deal.name}</p>
          <p className="text-muted-foreground">{conditions(deal)}</p>
          {deal.code && (
            <p className="inline-flex items-center gap-1.5 rounded-md border border-dashed px-2 py-1">
              <Ticket aria-hidden className="size-4" />
              <span>
                {t.rich("useCode", {
                  code: deal.code,
                  b: (chunks) => <span className="font-semibold tracking-wide">{chunks}</span>,
                })}
              </span>
            </p>
          )}
        </div>
        <p className="mt-auto text-sm">
          <span className="text-muted-foreground">{t("from")} </span>
          <s className="text-muted-foreground tabular-nums">
            <span className="sr-only">{t("regularPrice")} </span>
            {format.money(hotel.fromPrice, hotel.currency)}
          </s>{" "}
          <span className="text-lg font-semibold tabular-nums">
            {format.money(hotel.discountedFromPrice, hotel.currency)}
          </span>
          <span className="text-muted-foreground"> {t("perNight")}</span>
        </p>
      </div>
    </article>
  );
}
