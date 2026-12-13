import { Suspense } from "react";
import { DataTableSkeleton } from "@booking/ui/components/data-table";
import { SupportList } from "@/features/support/components/support-list";

export default function SupportPage() {
  return (
    <main className="flex w-full flex-col gap-4 px-4 py-4 md:h-screen lg:gap-6 lg:py-8">
      <h1 className="text-2xl font-semibold tracking-tight">ข้อความจากลูกค้า</h1>
      <Suspense fallback={<DataTableSkeleton />}>
        <SupportList />
      </Suspense>
    </main>
  );
}
