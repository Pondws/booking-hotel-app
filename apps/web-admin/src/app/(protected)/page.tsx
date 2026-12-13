import { Suspense } from "react";
import { Skeleton } from "@booking/ui/components/skeleton";
import { Dashboard } from "@/features/dashboard/components/dashboard";

export default function AdminHome() {
  return (
    <main className="w-full space-y-4 px-4 py-4 lg:space-y-6 lg:py-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">ภาพรวม</h1>
        <p className="text-sm text-muted-foreground">แขกเข้า–ออกวันนี้ อัตราการเข้าพัก และรายได้ของโรงแรมที่คุณดูแล</p>
      </header>
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <Dashboard />
      </Suspense>
    </main>
  );
}
