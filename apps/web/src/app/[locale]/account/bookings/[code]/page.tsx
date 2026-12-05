import type { Metadata } from "next";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@booking/ui/components/skeleton";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { BookingDetail } from "@/features/bookings/components/booking-detail";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("bookings.meta");
  return { title: `${t("detail")} · Booking Hotel` };
}

type Props = { params: Promise<{ code: string }> };

// `params` is runtime data: read it inside <Suspense fallback={<DetailFallback />}> so the shell can still prerender
async function BookingContent({ params }: Props) {
  const { code } = await params;
  return (
    <RequireAuth>
      <BookingDetail code={code} />
    </RequireAuth>
  );
}

export default function BookingPage({ params }: Props) {
  const t = useTranslations("bookings.meta");
  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">{t("detail")}</h1>
      <Suspense fallback={<DetailFallback />}>
        <BookingContent params={params} />
      </Suspense>
    </main>
  );
}

function DetailFallback() {
  const t = useTranslations("bookings");
  return (
    <div className="space-y-4" role="status" aria-busy="true" aria-label={t("loading")}>
      <Skeleton className="h-6 w-1/3" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}
