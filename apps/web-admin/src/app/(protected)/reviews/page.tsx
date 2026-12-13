import { Suspense } from "react";
import { DataTableSkeleton } from "@booking/ui/components/data-table";
import { ReviewList } from "@/features/reviews/components/review-list";

export default function ReviewsPage() {
  return (
    <main className="flex w-full flex-col gap-4 px-4 py-4 md:h-screen lg:gap-6 lg:py-8">
      <h1 className="text-2xl font-semibold tracking-tight">รีวิว</h1>
      <Suspense fallback={<DataTableSkeleton />}>
        <ReviewList />
      </Suspense>
    </main>
  );
}
