import type { Metadata } from "next";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { HotelResultsSkeleton } from "@/features/hotels/components/hotel-results";
import { HotelSearchView } from "@/features/hotels/components/hotel-search-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("hotels.meta");
  return { title: `${t("search")} · Booking Hotel` };
}

export default function HotelsPage() {
  const t = useTranslations("hotels.meta");
  return (
    <main>
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-8">
            <h1 className="text-2xl font-semibold tracking-tight">{t("search")}</h1>
            <HotelResultsSkeleton />
          </div>
        }
      >
        <HotelSearchView />
      </Suspense>
    </main>
  );
}
