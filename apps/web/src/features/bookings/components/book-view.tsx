"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import type { CreateBookingData } from "@booking/shared";
import { Button, buttonVariants } from "@booking/ui/components/button";
import { Skeleton } from "@booking/ui/components/skeleton";
import { useAvailability, useHotel } from "@/features/hotels/hooks";
import { Link } from "@/i18n/navigation";
import { ApiError } from "@/lib/api";
import { parseBookParams } from "../book-params";
import { BookingSummary } from "./booking-summary";
import { GuestForm } from "./guest-form";

/** `/book`: stay + room type from the URL, live quote, guest form that places the hold. */
export function BookView() {
  const searchParams = useSearchParams();
  const { hotel: slug, input } = parseBookParams(new URLSearchParams(searchParams.toString()));

  if (slug === null || input === null) return <ChooseDatesFirst slug={slug} />;
  return <BookHotel slug={slug} input={input} />;
}

function ChooseDatesFirst({ slug }: { slug: string | null }) {
  const t = useTranslations("bookings.book");
  return (
    <div className="space-y-3 rounded-xl border p-6 text-center">
      <h2 className="text-lg font-semibold">{t("chooseFirst")}</h2>
      <p className="text-sm text-muted-foreground">{t("chooseFirstHint")}</p>
      <Link
        href={slug ? `/hotels/${encodeURIComponent(slug)}` : "/hotels"}
        className={buttonVariants({ variant: "outline" })}
      >
        {slug ? t("backToHotel") : t("findStays")}
      </Link>
    </div>
  );
}

function BookHotel({ slug, input }: { slug: string; input: CreateBookingData }) {
  const t = useTranslations("bookings");
  const tc = useTranslations("common.actions");
  const { data: hotel, isPending, isError, error, refetch, isFetching } = useHotel(slug);
  const range = {
    checkIn: input.checkIn,
    checkOut: input.checkOut,
    guests: input.guests,
    promoCode: input.promoCode,
  };
  // Same query key as BookingSummary, so this shares its cache entry
  const availability = useAvailability(slug, range);

  if (isPending) return <BookViewSkeleton />;

  if (isError) {
    if (error instanceof ApiError && error.status === 404) return <ChooseDatesFirst slug={null} />;
    return (
      <div role="alert" className="space-y-3 rounded-xl border p-6 text-center">
        <p className="text-sm">{t("book.hotelError")}</p>
        <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
          {isFetching ? t("list.retrying") : tc("retry")}
        </Button>
      </div>
    );
  }

  const roomType = hotel.roomTypes.find((rt) => rt.id === input.roomTypeId);
  if (!roomType || roomType.capacity < input.guests) return <ChooseDatesFirst slug={slug} />;

  const entry = availability.data?.roomTypes.find((r) => r.roomTypeId === roomType.id);
  const canHold = entry?.available === true;

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_20rem] md:items-start">
      <GuestForm
        key={`${input.roomTypeId}|${input.checkIn}|${input.checkOut}|${input.guests}|${input.promoCode ?? ""}|${input.pointsToRedeem ?? 0}`}
        hotelSlug={slug} stay={input} canHold={canHold} />
      <BookingSummary hotel={hotel} roomType={roomType} range={range} points={input.pointsToRedeem ?? 0} />
    </div>
  );
}

export function BookViewSkeleton() {
  const t = useTranslations("bookings");
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_20rem]" role="status" aria-busy="true" aria-label={t("loading")}>
      <div className="space-y-4">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
      <Skeleton className="h-72 w-full" />
    </div>
  );
}
