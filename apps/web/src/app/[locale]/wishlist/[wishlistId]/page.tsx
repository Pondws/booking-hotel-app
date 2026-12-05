import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { WishlistDetailSkeleton, WishlistDetailView } from "@/features/wishlists/components/wishlist-detail-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("explore.pages.wishlist");
  return { title: `${t("title")} · Booking Hotel` };
}

type Props = { params: Promise<{ wishlistId: string }> };

// `params` is runtime data: read it inside <Suspense> so the shell can still prerender
async function WishlistContent({ params }: Props) {
  const { wishlistId } = await params;
  return (
    <RequireAuth>
      <WishlistDetailView wishlistId={wishlistId} />
    </RequireAuth>
  );
}

export default function WishlistDetailPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <Suspense fallback={<WishlistDetailSkeleton />}>
        <WishlistContent params={params} />
      </Suspense>
    </main>
  );
}
