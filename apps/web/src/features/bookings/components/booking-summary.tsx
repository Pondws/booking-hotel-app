"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import type { AvailabilityQuery, HotelDetail, RoomType } from "@booking/shared";
import { Button } from "@booking/ui/components/button";
import { Skeleton } from "@booking/ui/components/skeleton";
import { useFormat } from "@/features/hotels/format";
import { useAvailability } from "@/features/hotels/hooks";
import type { RoomAvailability } from "@/features/hotels/components/room-type-card";
import { PointsForm } from "./points-form";
import { PromoCodeForm } from "./promo-code-form";

type Props = { hotel: HotelDetail; roomType: RoomType; range: AvailabilityQuery; points: number };

/** Live quote for the chosen room type; re-fetched when a hold fails. */
export function BookingSummary({ hotel, roomType, range, points }: Props) {
  const t = useTranslations("bookings.book");
  const format = useFormat();
  const availability = useAvailability(hotel.slug, range);
  const cover = hotel.images[0] ?? roomType.images[0];
  const entry = availability.data?.roomTypes.find((r) => r.roomTypeId === roomType.id);

  return (
    // order-first: on one column the price shows above the "hold" button, so nobody commits before seeing the total.
    <section
      aria-labelledby="summary-heading"
      className="order-first space-y-4 rounded-xl border bg-card p-4 shadow-sm md:sticky md:top-24 md:order-none"
    >
      <h2 id="summary-heading" className="sr-only">
        {t("summary")}
      </h2>
      <div className="relative aspect-video overflow-hidden rounded-md bg-muted">
        {cover && (
          <Image
            src={cover.url}
            alt={cover.alt ?? hotel.name}
            fill
            priority
            sizes="(min-width: 768px) 400px, 100vw"
            className="object-cover"
          />
        )}
      </div>
      <div>
        <p className="text-lg font-semibold">{hotel.name}</p>
        <p className="text-sm text-muted-foreground">{roomType.name}</p>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted-foreground">{t("dates")}</dt>
        <dd>{format.dateRange(range.checkIn, range.checkOut)}</dd>
        <dt className="text-muted-foreground">{t("guests")}</dt>
        <dd>{format.guests(range.guests)}</dd>
        {entry?.available && (
          <>
            <dt className="text-muted-foreground">{t("nights")}</dt>
            <dd>{entry.quote.nights}</dd>
          </>
        )}
      </dl>
      <Quote
        isPending={availability.isPending}
        isError={availability.isError}
        isFetching={availability.isFetching}
        retry={() => void availability.refetch()}
        entry={entry}
        points={points}
      />
      <PromoCodeForm
        current={range.promoCode}
        status={availability.data?.promoCode}
        appliedCode={availability.data ? (entry?.quote.discount?.code ?? null) : undefined}
      />
      <PointsForm current={points} total={entry?.available ? entry.quote.total : undefined} />
    </section>
  );
}

type QuoteProps = {
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  retry: () => void;
  entry: RoomAvailability | undefined;
  /** Reward points to take off the quote (the API re-checks the amount when holding). */
  points: number;
};

function Quote({ isPending, isError, isFetching, retry, entry, points }: QuoteProps) {
  const t = useTranslations("bookings");
  const tc = useTranslations("common.actions");
  const format = useFormat();
  if (isPending) {
    return (
      <div className="space-y-2" role="status" aria-busy="true" aria-label={t("book.loadingPrice")}>
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-6 w-1/3" />
      </div>
    );
  }
  if (isError) {
    return (
      <div role="alert" className="space-y-3">
        <p className="text-sm">{t("book.quoteError")}</p>
        <Button variant="outline" onClick={retry} disabled={isFetching}>
          {isFetching ? t("list.retrying") : tc("retry")}
        </Button>
      </div>
    );
  }
  if (!entry || !entry.available) {
    return (
      <p role="status" className="text-sm font-medium text-destructive">
        {t("book.soldOut")}
      </p>
    );
  }

  const { quote } = entry;
  return (
    <div className="space-y-3">
      <ul className="space-y-1 text-sm tabular-nums">
        {quote.nightly.map((night) => (
          <li key={night.date} className="flex justify-between gap-4">
            <span className="text-muted-foreground">{format.date(night.date)}</span>
            <span>{format.money(night.price, quote.currency)}</span>
          </li>
        ))}
      </ul>
      {(quote.discount || points > 0) && (
        <dl className="space-y-1 border-t pt-3 text-sm tabular-nums">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">{t("book.roomPrice")}</dt>
            <dd>{format.money(quote.subtotal, quote.currency)}</dd>
          </div>
          {quote.discount && (
            <div className="flex justify-between gap-4 text-primary">
              <dt>{t("book.discount", { percent: quote.discount.percentOff, name: quote.discount.name })}</dt>
              <dd>−{format.money(quote.discount.amount, quote.currency)}</dd>
            </div>
          )}
          {points > 0 && (
            <div className="flex justify-between gap-4 text-primary">
              <dt>{t("book.pointsUsed", { points: format.number(points) })}</dt>
              <dd>−{format.money(points, quote.currency)}</dd>
            </div>
          )}
        </dl>
      )}
      <p className="flex justify-between gap-4 border-t pt-3 text-base font-semibold tabular-nums">
        <span>{t("book.total")}</span>
        <span>{format.money(Math.max(0, quote.total - points), quote.currency)}</span>
      </p>
    </div>
  );
}
