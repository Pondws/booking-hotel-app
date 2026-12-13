"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Button } from "@booking/ui/components/button";
import { Skeleton } from "@booking/ui/components/skeleton";
import { AdminOnly } from "@/components/admin-only";
import { DetailTabs, DetailTabsList, HistoryPanel } from "@/components/detail-tabs";
import { HistoryCard } from "@/components/history-card";
import { StaffAccessCard, StaffStatusBadge } from "@/features/staff/components/staff-access-card";
import { StaffHotelsCard } from "@/features/staff/components/staff-hotels-card";
import { StaffProfileForm } from "@/features/staff/components/staff-profile-card";
import { useStaff } from "@/features/staff/hooks";
import { ApiError } from "@/lib/api";

export default function StaffMemberPage() {
  return (
    <main className="w-full space-y-4 px-4 py-4 lg:space-y-6 lg:py-8">
      <AdminOnly>
        <StaffMember />
      </AdminOnly>
    </main>
  );
}

function StaffMember() {
  const { userId } = useParams<{ userId: string }>();
  const { data: staff, isPending, isError, error, refetch } = useStaff(userId);

  if (isPending) {
    return (
      <div className="space-y-6" aria-busy>
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (isError) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">ไม่พบพนักงาน</h1>
          <p className="text-sm text-muted-foreground">ลิงก์อาจไม่ถูกต้อง หรือบัญชีนี้ไม่ใช่พนักงาน</p>
          <Button asChild variant="link" className="px-0">
            <Link href="/staff">กลับไปที่รายชื่อพนักงาน</Link>
          </Button>
        </div>
      );
    }
    return (
      <div role="alert" className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">โหลดข้อมูลพนักงานไม่สำเร็จ</h1>
        <Button variant="outline" onClick={() => void refetch()}>
          ลองอีกครั้ง
        </Button>
      </div>
    );
  }

  return (
    <DetailTabs>
      {/* Remount when another staff member is opened so the form defaults follow */}
      <StaffProfileForm
        key={staff.id}
        staff={staff}
        tabs={<DetailTabsList />}
        heading={
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{staff.name}</h1>
              <StaffStatusBadge isActive={staff.isActive} />
            </div>
            <p className="text-sm text-muted-foreground">{staff.email}</p>
          </div>
        }
      >
        <StaffHotelsCard staff={staff} />
        <StaffAccessCard staff={staff} />
      </StaffProfileForm>
      <HistoryPanel>
        <HistoryCard filter={{ entityType: "STAFF", entityId: staff.id }} />
      </HistoryPanel>
    </DetailTabs>
  );
}
