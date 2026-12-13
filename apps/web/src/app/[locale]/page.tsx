import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, BadgeCheck, BadgePercent, CalendarX2, ShieldCheck, Tag } from "lucide-react";
import { HOLD_MINUTES, hotelSearchQuerySchema } from "@booking/shared";
import { buttonVariants } from "@booking/ui/components/button";
import { cn } from "@booking/ui/lib/utils";
import { Link } from "@/i18n/navigation";
import { HotelResults, HotelResultsSkeleton } from "@/features/hotels/components/hotel-results";
import { DestinationGrid } from "@/features/destinations/components/destination-grid";
import { HeroVideo } from "@/features/home/components/hero-video";
import { SearchBar } from "@/features/hotels/components/search-bar";

// Two rows of cards as a teaser; the section's "See all" goes to /hotels for the full, paginated list
const PREVIEW = hotelSearchQuerySchema.parse({ pageSize: 6 });

/** Served from apps/web/public; keep it short (≈10–20 s), muted-friendly, ≤ 1080p and a few MB. */
const HERO_VIDEO = "/videos/hero.mp4";

const PROMISES = [
  { icon: Tag, key: "price" },
  { icon: CalendarX2, key: "cancel" },
  { icon: ShieldCheck, key: "payment" },
  { icon: BadgeCheck, key: "reviews" },
] as const;

/*
 * Layout (ui-ux-pro-max "Hero-Centric + Social Proof"): full-bleed hero (headline + the one primary action, the
 * search) → a value-prop strip of the promises we can prove → destinations → hotels with real guest ratings →
 * the deals band as the closing call to action.
 */
export default function Home() {
  const t = useTranslations("home");
  const tc = useTranslations("common.actions");
  return (
    <main>
      {/*
        Hero: muted looping video in full colour (navy fill while it loads), a dark gradient from the left and
        bottom only behind the white text, and the frosted search card inside the hero.
      */}
      <section aria-labelledby="hero-heading" className="relative isolate overflow-hidden bg-primary text-primary-foreground">
        <HeroVideo src={HERO_VIDEO} />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-r from-black/65 via-black/30 to-black/5"
        />
        <div className="mx-auto w-full max-w-6xl px-4 pt-20 pb-24 sm:pt-28 sm:pb-28">
          <div className="max-w-3xl space-y-4">
            <p className="flex items-center gap-3 text-sm font-medium tracking-wide text-primary-foreground/90">
              <span aria-hidden className="h-px w-8 bg-highlight" />
              {t("heroEyebrow")}
            </p>
            <h1
              id="hero-heading"
              className="text-4xl leading-tight font-semibold text-balance drop-shadow-md sm:text-6xl"
            >
              {t("heroTitle")}
            </h1>
            <p className="max-w-2xl text-base text-primary-foreground/90 drop-shadow sm:text-lg">{t("heroBody")}</p>
          </div>
          <SearchBar variant="glass" className="mt-8 sm:mt-10" />
        </div>
      </section>

      {/* Value-prop strip: what every booking gets, stated once, right under the hero */}
      <section aria-labelledby="why-heading" className="border-b bg-card">
        <h2 id="why-heading" className="sr-only">
          {t("whyTitle")}
        </h2>
        <ul className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {PROMISES.map(({ icon: Icon, key }) => (
            <li key={key} className="flex gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <Icon aria-hidden className="size-5" />
              </span>
              <div className="space-y-1">
                <h3 className="font-semibold">{t(`promises.${key}Title`)}</h3>
                <p className="text-sm text-muted-foreground">
                  {t(`promises.${key}Body`, { minutes: HOLD_MINUTES })}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="mx-auto w-full max-w-6xl space-y-16 px-4 py-14">
        <section aria-labelledby="destinations-heading" className="space-y-6">
          <SectionHeading
            id="destinations-heading"
            title={t("destinationsTitle")}
            subtitle={t("destinationsSubtitle")}
            action={{ href: "/destinations", label: tc("seeAll") }}
          />
          <DestinationGrid limit={4} />
        </section>

        <section aria-labelledby="hotels-heading" className="space-y-6">
          <SectionHeading
            id="hotels-heading"
            title={t("hotelsTitle")}
            subtitle={t("hotelsSubtitle")}
            action={{ href: "/hotels", label: tc("seeAll") }}
          />
          <Suspense fallback={<HotelResultsSkeleton />}>
            <HotelResults query={PREVIEW} preview />
          </Suspense>
        </section>

        {/* Closing call to action: navy band, the gold button is its only accent */}
        <section
          aria-labelledby="deals-heading"
          className="flex flex-col gap-6 rounded-xl bg-primary p-6 text-primary-foreground sm:flex-row sm:items-center sm:justify-between sm:p-10"
        >
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-foreground/10">
              <BadgePercent aria-hidden className="size-6" />
            </span>
            <div className="space-y-1">
              <h2 id="deals-heading" className="text-2xl font-semibold">
                {t("dealsTitle")}
              </h2>
              <p className="text-sm text-primary-foreground/80 sm:text-base">{t("dealsBody")}</p>
            </div>
          </div>
          <Link
            href="/deals"
            className={cn(
              buttonVariants({ size: "lg" }),
              "shrink-0 bg-highlight text-highlight-foreground hover:bg-highlight/90 focus-visible:ring-primary-foreground/70",
            )}
          >
            {t("dealsCta")}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </section>
      </div>
    </main>
  );
}

type HeadingProps = {
  id: string;
  title: string;
  subtitle?: string;
  action?: { href: string; label: string };
};

function SectionHeading({ id, title, subtitle, action }: HeadingProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div className="space-y-1">
        <h2 id={id} className="text-2xl font-semibold sm:text-3xl">
          {title}
        </h2>
        {subtitle && <p className="text-sm text-muted-foreground sm:text-base">{subtitle}</p>}
      </div>
      {action && (
        <Link
          href={action.href}
          className="inline-flex min-h-6 items-center gap-1 rounded-sm text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {action.label}
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      )}
    </div>
  );
}
