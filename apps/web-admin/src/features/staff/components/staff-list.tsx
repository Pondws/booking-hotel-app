"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ADMIN_STAFF_SORTS,
  ADMIN_STAFF_STATUS_FILTERS,
  type AdminStaffListQuery,
  type AdminStaffStatusFilter,
  type AdminStaffSummary,
} from "@booking/shared";
import { Badge } from "@booking/ui/components/badge";
import { Button } from "@booking/ui/components/button";
import { DataTable, DataTableSkeleton, type DataTableColumn } from "@booking/ui/components/data-table";
import { Input } from "@booking/ui/components/input";
import { Label } from "@booking/ui/components/label";
import { SelectField } from "@booking/ui/components/select-field";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { FilterPopover } from "@/components/filter-popover";
import { Pagination } from "@/components/pagination";
import { ROW_ACTIONS_COLUMN, RowActions } from "@/components/row-actions";
import { HotelFilterSelect } from "@/features/hotels/components/hotel-filter-select";
import { querySort, tableSort } from "@/lib/list-sort";
import { useStaffList } from "../hooks";
import { StaffStatusBadge } from "./staff-access-card";
import { parseListParams, serializeListParams } from "../list-params";

const MAX_HOTEL_BADGES = 3;

const STATUS_LABELS: Record<AdminStaffStatusFilter, string> = {
  all: "ทุกสถานะ",
  active: "ใช้งานอยู่",
  inactive: "ปิดบัญชีแล้ว",
};
const STATUS_OPTIONS = ADMIN_STAFF_STATUS_FILTERS.map((s) => ({ value: s, label: STATUS_LABELS[s] }));

const COLUMNS: DataTableColumn<AdminStaffSummary>[] = [
  {
    id: "name",
    header: "ชื่อ",
    sortable: true,
    className: "font-medium",
    cell: (s) => (
      <Link href={`/staff/${s.id}`} className="hover:underline">
        {s.name}
      </Link>
    ),
  },
  { id: "email", header: "อีเมล", sortable: true, className: "text-muted-foreground", cell: (s) => s.email },
  {
    // sorted by how many hotels
    id: "hotels",
    header: "โรงแรมที่ดูแล",
    sortable: true,
    cell: (s) =>
      s.hotels.length === 0 ? (
        <span className="text-sm text-muted-foreground">ยังไม่ได้มอบหมาย</span>
      ) : (
        <div className="flex flex-wrap gap-1">
          {s.hotels.slice(0, MAX_HOTEL_BADGES).map((h) => (
            <Badge key={h.id} variant="secondary">
              {h.name}
            </Badge>
          ))}
          {s.hotels.length > MAX_HOTEL_BADGES && (
            <Badge variant="outline">+{s.hotels.length - MAX_HOTEL_BADGES}</Badge>
          )}
        </div>
      ),
  },
  { id: "status", header: "สถานะ", sortable: true, cell: (s) => <StaffStatusBadge isActive={s.isActive} /> },
  { ...ROW_ACTIONS_COLUMN, cell: (s) => <StaffRowActions staff={s} /> },
];

function StaffRowActions({ staff }: { staff: AdminStaffSummary }) {
  const router = useRouter();
  return <RowActions label={staff.name} onEdit={() => router.push(`/staff/${staff.id}`)} />;
}

export function StaffList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = parseListParams(new URLSearchParams(searchParams.toString()));
  const { data, isPending, isError, isPlaceholderData, refetch } = useStaffList(query);

  const navigate = (next: Partial<AdminStaffListQuery>) =>
    router.push(`${pathname}${serializeListParams({ ...query, ...next })}`);
  const hasFilters = query.q !== undefined || query.status !== "all" || query.hotelId !== undefined;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <form
          key={query.q ?? ""}
          role="search"
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const value = new FormData(e.currentTarget).get("q");
            navigate({ q: typeof value === "string" && value.trim() ? value.trim() : undefined, page: 1 });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="staff-search">ค้นหา</Label>
            <Input id="staff-search" name="q" placeholder="ชื่อหรืออีเมล" defaultValue={query.q ?? ""} />
          </div>
          <Button type="submit" variant="outline">
            ค้นหา
          </Button>
        </form>
        <FilterPopover
          inline
          activeCount={[query.hotelId !== undefined, query.status !== "all"].filter(Boolean).length}
          onClear={() => navigate({ hotelId: undefined, status: "all", page: 1 })}
        >
          <div className="space-y-2">
            <Label htmlFor="staff-hotel">โรงแรมที่ดูแล</Label>
            <HotelFilterSelect
              id="staff-hotel"
              className="w-full lg:w-48"
              value={query.hotelId}
              onChange={(hotelId) => navigate({ hotelId, page: 1 })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="staff-status">สถานะ</Label>
            <SelectField
              id="staff-status"
              className="w-full lg:w-40"
              options={STATUS_OPTIONS}
              value={query.status}
              onValueChange={(status) => navigate({ status, page: 1 })}
            />
          </div>
        </FilterPopover>
      </div>

      {isPending ? (
        <DataTableSkeleton />
      ) : isError ? (
        <div role="alert" className="space-y-2">
          <p className="text-sm">โหลดรายชื่อพนักงานไม่สำเร็จ</p>
          <Button variant="outline" onClick={() => void refetch()}>
            ลองอีกครั้ง
          </Button>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-4">
          <DataTable
            fill
            caption="พนักงาน"
            columns={COLUMNS}
            rows={data.items}
            getRowKey={(s) => s.id}
            onRowClick={(s) => router.push(`/staff/${s.id}`)}
            sort={tableSort(query)}
            onSortChange={(next) => navigate({ ...querySort(ADMIN_STAFF_SORTS, next), page: 1 })}
            busy={isPlaceholderData}
            emptyIcon={hasFilters ? <SearchX className="size-6" /> : undefined}
            empty={
              <EmptyState
                message={hasFilters ? "ไม่พบพนักงานที่ตรงกับตัวกรอง" : "ยังไม่มีพนักงาน"}
                clearHref={hasFilters ? pathname : undefined}
              />
            }
            pagination={
              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                total={data.total}
                pageSize={data.pageSize}
                onPageSizeChange={(pageSize) => navigate({ pageSize, page: 1 })}
                hrefFor={(page) => `${pathname}${serializeListParams({ ...query, page })}`}
                label="หน้ารายชื่อพนักงาน"
              />
            }
          />
        </div>
      )}
    </div>
  );
}
