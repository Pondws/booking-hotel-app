"use client";

import { useTranslations } from "next-intl";
import { Car, Coffee, Laptop, Star, Users, Waves, type LucideIcon } from "lucide-react";
import type { HotelSearchQuery } from "@booking/shared";
import { Skeleton } from "@booking/ui/components/skeleton";
import { useHotelAmenities } from "@/features/hotels/hooks";
import { searchHref } from "@/features/hotels/search-params";
import { Link } from "@/i18n/navigation";

type IdeaId = "pool" | "family" | "breakfast" | "parking" | "wifi" | "topRated";

type Idea = {
  /** Message key under explore.ideas (title + body). */
  id: IdeaId;
  icon: LucideIcon;
  query: Partial<HotelSearchQuery>;
  /** Shown only when the admin catalog has this hotel amenity, so the link isn't empty by design. */
  needsAmenity?: string;
};

// Themes are search shortcuts built on the /hotels filters (11.1): no separate theme data to maintain
const IDEAS: Idea[] = [
  { id: "pool", icon: Waves, query: { amenities: ["pool"] }, needsAmenity: "pool" },
  { id: "family", icon: Users, query: { guests: 4 } },
  { id: "breakfast", icon: Coffee, query: { amenities: ["breakfast"] }, needsAmenity: "breakfast" },
  { id: "parking", icon: Car, query: { amenities: ["parking"] }, needsAmenity: "parking" },
  { id: "wifi", icon: Laptop, query: { amenities: ["wifi"] }, needsAmenity: "wifi" },
  { id: "topRated", icon: Star, query: { minRating: 4.5, sort: "rating_desc" } },
];

const GRID = "grid gap-3 sm:grid-cols-2 lg:grid-cols-3";

export function TripIdeas() {
  const t = useTranslations("explore.ideas");
  const { data: amenities, isPending, isError } = useHotelAmenities();

  if (isPending) {
    return (
      <div className={GRID} role="status" aria-busy="true" aria-label={t("loading")}>
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  // If the amenity list fails, keep the themes that don't depend on it rather than showing an error
  const codes = new Set(isError ? [] : amenities.map((a) => a.code));
  const ideas = IDEAS.filter((idea) => idea.needsAmenity === undefined || codes.has(idea.needsAmenity));

  return (
    <ul className={GRID}>
      {ideas.map(({ id, icon: Icon, query }) => (
        <li key={id}>
          <Link
            href={searchHref({ ...query, page: 1 })}
            className="flex h-full items-center gap-3 rounded-xl border bg-card p-4 outline-none transition-shadow hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
              <Icon aria-hidden className="size-5" />
            </span>
            <span className="min-w-0 space-y-0.5">
              <span className="block font-medium">{t(`${id}.title`)}</span>
              <span className="block text-sm text-muted-foreground">{t(`${id}.body`)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
