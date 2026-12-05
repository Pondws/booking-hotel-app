import type { Metadata } from "next";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@booking/ui/components/skeleton";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { BookingList } from "@/features/bookings/components/booking-list";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("bookings.meta");
  return { title: `${t("list")} · Booking Hotel` };
}

export default function MyBookingsPage() {
  const t = useTranslations("bookings.meta");
  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">{t("list")}</h1>
      <Suspense fallback={<ListFallback />}>
        <RequireAuth>
          <BookingList />
        </RequireAuth>
      </Suspense>
    </main>
  );
}

function ListFallback() {
  const t = useTranslations("bookings");
  return (
    <div className="space-y-4" role="status" aria-busy="true" aria-label={t("loading")}>
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}
