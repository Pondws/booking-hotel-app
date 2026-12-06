"use client";

import { useTranslations } from "next-intl";
import { Star } from "lucide-react";
import type { PublicReview } from "@booking/shared";
import { Button } from "@booking/ui/components/button";
import { Skeleton } from "@booking/ui/components/skeleton";
import { cn } from "@booking/ui/lib/utils";
import { useFormat } from "../format";
import { useHotelReviews } from "../hooks";

const RATINGS = [1, 2, 3, 4, 5] as const;

type Props = { slug: string; ratingAvg: number; reviewCount: number };

/** Hotel page reviews: average + count, newest reviews first, "Show more" loads the next page. */
export function ReviewsSection({ slug, ratingAvg, reviewCount }: Props) {
  const t = useTranslations("hotels");
  const tc = useTranslations("common");
  const format = useFormat();
  const reviews = useHotelReviews(slug);
  const items = reviews.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="space-y-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="reviews-heading" className="text-xl font-semibold">
          {t("reviews.title")}
        </h2>
        {reviewCount > 0 && (
          <p className="flex items-center gap-1.5 text-sm">
            <Star aria-hidden className="size-4 fill-highlight text-highlight" />
            <span className="font-semibold tabular-nums">{ratingAvg.toFixed(1)}</span>
            <span className="text-muted-foreground">
              {format.ratingWord(ratingAvg)} · {format.reviews(reviewCount)}
            </span>
          </p>
        )}
      </div>

      {reviews.isPending ? (
        <ReviewListSkeleton />
      ) : reviews.isError && items.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
          <p className="text-sm">{t("reviews.error")}</p>
          <Button variant="outline" onClick={() => void reviews.refetch()} disabled={reviews.isFetching}>
            {reviews.isFetching ? t("results.retrying") : tc("actions.retry")}
          </Button>
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-xl border p-6 text-center text-sm text-muted-foreground">{t("reviews.empty")}</p>
      ) : (
        <>
          <ul className="divide-y rounded-xl border">
            {items.map((review) => (
              <li key={review.id} className="p-4">
                <ReviewItem review={review} />
              </li>
            ))}
          </ul>
          {reviews.isFetchNextPageError && (
            <p role="alert" className="text-sm text-destructive">
              {t("reviews.moreError")}
            </p>
          )}
          {reviews.hasNextPage && (
            <Button
              variant="outline"
              onClick={() => void reviews.fetchNextPage()}
              disabled={reviews.isFetchingNextPage}
            >
              {reviews.isFetchingNextPage ? tc("status.loadingEllipsis") : t("reviews.more")}
            </Button>
          )}
        </>
      )}
    </section>
  );
}

function ReviewItem({ review }: { review: PublicReview }) {
  const t = useTranslations("hotels.reviews");
  const format = useFormat();
  return (
    <article className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex gap-0.5" aria-hidden>
          {RATINGS.map((n) => (
            <Star
              key={n}
              className={cn("size-4", n <= review.rating ? "fill-highlight text-highlight" : "text-muted-foreground")}
            />
          ))}
        </span>
        <span className="sr-only">{t("rated", { rating: review.rating })}</span>
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{review.authorName}</span> ·{" "}
          {t("stayed", { date: format.monthYear(review.stayedAt) })}
        </p>
      </div>
      {review.comment && <p className="text-sm break-words whitespace-pre-line">{review.comment}</p>}
    </article>
  );
}

function ReviewListSkeleton() {
  const t = useTranslations("hotels.reviews");
  return (
    <div className="space-y-3" role="status" aria-busy="true" aria-label={t("loading")}>
      {[0, 1].map((i) => (
        <div key={i} className="space-y-2 rounded-lg border p-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      ))}
    </div>
  );
}
