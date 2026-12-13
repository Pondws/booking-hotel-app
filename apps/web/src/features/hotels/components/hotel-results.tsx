"use client";

import { useTranslations } from "next-intl";
import { SearchX } from "lucide-react";
import type { HotelSearchQuery } from "@booking/shared";
import { Button } from "@booking/ui/components/button";
import { cn } from "@booking/ui/lib/utils";
import { Link } from "@/i18n/navigation";
import { useHotelSearch } from "../hooks";
import { hasActiveFilters, searchHref } from "../search-params";
import { HotelCard, HotelCardSkeleton } from "./hotel-card";
import { Pagination } from "@/components/pagination";

const GRID = "grid gap-5 sm:grid-cols-2 lg:grid-cols-3";

export function HotelResultsSkeleton() {
  const t = useTranslations("hotels.results");
  return (
    <div className={GRID} role="status" aria-busy="true" aria-label={t("loading")}>
      {Array.from({ length: 6 }, (_, i) => (
        <HotelCardSkeleton key={i} />
      ))}
    </div>
  );
}

function hasFilters(q: HotelSearchQuery): boolean {
  return q.city !== undefined || q.checkIn !== undefined || q.guests !== undefined;
}

type Props = {
  query: HotelSearchQuery;
  /** `/hotels` shows the count line; the home page doesn't. */
  showCount?: boolean;
  /** Home page teaser: one page of cards, no pagination (its section links to /hotels). */
  preview?: boolean;
};

export function HotelResults({ query, showCount = false, preview = false }: Props) {
  const t = useTranslations("hotels.results");
  const tc = useTranslations("common.actions");
  const { data, isPending, isError, refetch, isFetching, isPlaceholderData } = useHotelSearch(query);

  if (isPending) return <HotelResultsSkeleton />;

  if (isError) {
    return (
      <div className="space-y-3 rounded-xl border p-6 text-center">
        <p className="text-sm">{t("error")}</p>
        <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
          {isFetching ? t("retrying") : tc("retry")}
        </Button>
      </div>
    );
  }

  const stay = { checkIn: query.checkIn, checkOut: query.checkOut, guests: query.guests };
  const hrefFor = (page: number) => searchHref({ ...query, page });

  if (data.items.length === 0) {
    // A page past the end still knows the real total
    if (data.total > 0) {
      return (
        <div className="space-y-2 rounded-xl border p-6 text-center">
          <p className="font-medium">{t("pastEnd")}</p>
          <Link href={hrefFor(1)} className="inline-flex min-h-6 items-center text-sm underline underline-offset-4">
            {t("backToFirst")}
          </Link>
        </div>
      );
    }
    return (
      <div className="space-y-2 rounded-xl border p-8 text-center">
        <SearchX aria-hidden className="mx-auto size-8 text-muted-foreground" />
        {hasActiveFilters(query) ? (
          <>
            <p className="font-medium">{t("noFilterMatch")}</p>
            <p className="text-sm text-muted-foreground">{t("noFilterMatchHint")}</p>
            <Link
              href={searchHref({
                city: query.city,
                checkIn: query.checkIn,
                checkOut: query.checkOut,
                guests: query.guests,
                sort: query.sort,
              })}
              className="inline-flex min-h-6 items-center text-sm underline underline-offset-4"
            >
              {t("clearFilters")}
            </Link>
          </>
        ) : hasFilters(query) ? (
          <>
            <p className="font-medium">{t("noMatch")}</p>
            <p className="text-sm text-muted-foreground">{t("noMatchHint")}</p>
            <Link href="/hotels" className="inline-flex min-h-6 items-center text-sm underline underline-offset-4">
              {t("clearFilters")}
            </Link>
          </>
        ) : (
          <p className="font-medium">{t("empty")}</p>
        )}
      </div>
    );
  }

  const busy = isPlaceholderData && isFetching;

  return (
    <section aria-labelledby="results-heading" className="space-y-4">
      <h2 id="results-heading" className="sr-only">
        {t("heading")}
      </h2>
      <p aria-live="polite" className={cn("text-sm text-muted-foreground", !showCount && "sr-only")}>
        {t("count", {
          hasCity: query.city ? "yes" : "no",
          city: query.city ?? "",
          count: data.total,
          dated: query.checkIn ? "yes" : "no",
        })}
      </p>
      <div aria-busy={busy} className={cn(GRID, "transition-opacity", busy && "opacity-60")}>
        {data.items.map((hotel, i) => (
          <HotelCard key={hotel.id} hotel={hotel} stay={stay} priority={i < 3} />
        ))}
      </div>
      {!preview && <Pagination page={data.page} totalPages={data.totalPages} hrefFor={hrefFor} />}
    </section>
  );
}
