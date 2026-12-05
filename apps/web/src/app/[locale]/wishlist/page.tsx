import type { Metadata } from "next";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { WishlistOverview, WishlistOverviewSkeleton } from "@/features/wishlists/components/wishlist-overview";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("explore.pages.wishlist");
  return { title: `${t("title")} · Booking Hotel` };
}

export default function WishlistPage() {
  const t = useTranslations("explore.pages.wishlist");
  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
      </div>
      <Suspense fallback={<WishlistOverviewSkeleton />}>
        <RequireAuth>
          <WishlistOverview />
        </RequireAuth>
      </Suspense>
    </main>
  );
}
