import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { DestinationGrid } from "@/features/destinations/components/destination-grid";
import { TripIdeas } from "@/features/destinations/components/trip-ideas";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("explore.pages.destinations");
  return { title: `${t("title")} · Booking Hotel` };
}

export default function DestinationsPage() {
  const t = useTranslations("explore.pages.destinations");
  return (
    <main className="mx-auto w-full max-w-6xl space-y-12 px-4 py-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
      </div>
      <section aria-labelledby="cities-heading" className="space-y-4">
        <h2 id="cities-heading" className="text-xl font-semibold">
          {t("cities")}
        </h2>
        <DestinationGrid />
      </section>
      <section aria-labelledby="ideas-heading" className="space-y-4">
        <div className="space-y-1">
          <h2 id="ideas-heading" className="text-xl font-semibold">
            {t("ideas")}
          </h2>
          <p className="text-sm text-muted-foreground">{t("ideasIntro")}</p>
        </div>
        <TripIdeas />
      </section>
    </main>
  );
}
