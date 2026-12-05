import type { Metadata } from "next";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { BookView, BookViewSkeleton } from "@/features/bookings/components/book-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("bookings.meta");
  return { title: `${t("book")} · Booking Hotel` };
}

export default function BookPage() {
  const t = useTranslations("bookings.meta");
  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">{t("book")}</h1>
      <Suspense fallback={<BookViewSkeleton />}>
        <RequireAuth>
          <BookView />
        </RequireAuth>
      </Suspense>
    </main>
  );
}
