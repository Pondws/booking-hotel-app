"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ADMIN_HOTEL_SORTS, type AdminHotelListQuery, type AdminHotelSummary } from "@booking/shared";
import { Badge } from "@booking/ui/components/badge";
import { Button } from "@booking/ui/components/button";
import {
  DataTable,
  DataTableSkeleton,
  type DataTableColumn,
} from "@booking/ui/components/data-table";
import { Input } from "@booking/ui/components/input";
import { Label } from "@booking/ui/components/label";
import { SelectField } from "@booking/ui/components/select-field";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { FilterPopover } from "@/components/filter-popover";
import { Pagination } from "@/components/pagination";
import { ROW_ACTIONS_COLUMN, RowActions } from "@/components/row-actions";
import { useMe } from "@/features/auth/hooks";
import { querySort, tableSort } from "@/lib/list-sort";
import { useAdminHotels } from "../hooks";
import { parseListParams, serializeListParams } from "../list-params";
import { DeleteHotelDialog } from "./delete-hotel-dialog";

const STATUS_OPTIONS = [
  { value: "all", label: "ทุกสถานะ" },
  { value: "active", label: "เปิดใช้งาน" },
  { value: "inactive", label: "ปิดใช้งาน" },
] as const;

const dateFormat = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Bangkok",
});

export function HotelStatusBadge({ isActive }: { isActive: boolean }) {
  return <Badge variant={isActive ? "success" : "danger"}>{isActive ? "เปิดใช้งาน" : "ปิดใช้งาน"}</Badge>;
}

const COLUMNS: DataTableColumn<AdminHotelSummary>[] = [
  {
    id: "name",
    header: "ชื่อ",
    sortable: true,
    className: "font-medium",
    cell: (hotel) => (
      <Link href={`/hotels/${hotel.id}`} className="hover:underline">
        {hotel.name}
      </Link>
    ),
  },
  { id: "city", header: "เมือง", sortable: true, cell: (hotel) => hotel.city },
  {
    id: "status",
    header: "สถานะ",
    sortable: true,
    cell: (hotel) => <HotelStatusBadge isActive={hotel.isActive} />,
  },
  {
    id: "updated",
    header: "อัปเดตล่าสุด",
    sortable: true,
    className: "text-muted-foreground tabular-nums",
    cell: (hotel) => dateFormat.format(new Date(hotel.updatedAt)),
  },
  { ...ROW_ACTIONS_COLUMN, cell: (hotel) => <HotelRowActions hotel={hotel} /> },
];

/** Delete shows for ADMIN on deactivated hotels with no delete blockers (the API enforces all of it). */
function HotelRowActions({ hotel }: { hotel: AdminHotelSummary }) {
  const router = useRouter();
  const { data: me } = useMe();
  const [deleting, setDeleting] = useState(false);
  const canDelete = me?.role === "ADMIN" && hotel.deletable && !hotel.isActive;
  return (
    <>
      <RowActions
        label={hotel.name}
        onEdit={() => router.push(`/hotels/${hotel.id}`)}
        onDelete={canDelete ? () => setDeleting(true) : undefined}
      />
      {canDelete && <DeleteHotelDialog hotel={hotel} open={deleting} onOpenChange={setDeleting} />}
    </>
  );
}

export function HotelList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = parseListParams(new URLSearchParams(searchParams.toString()));
  const { data: me } = useMe();
  const { data, isPending, isError, isPlaceholderData, refetch } = useAdminHotels(query);

  const navigate = (next: Partial<AdminHotelListQuery>) =>
    router.push(`${pathname}${serializeListParams({ ...query, ...next })}`);
  const hasFilters = query.q !== undefined || query.status !== "all";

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
            <Label htmlFor="hotel-search">ค้นหา</Label>
            <Input id="hotel-search" name="q" placeholder="ชื่อหรือเมือง" defaultValue={query.q ?? ""} />
          </div>
          <Button type="submit" variant="outline">
            ค้นหา
          </Button>
        </form>
        <FilterPopover
          inline
          activeCount={query.status !== "all" ? 1 : 0}
          onClear={() => navigate({ status: "all", page: 1 })}
        >
          <div className="space-y-2">
            <Label htmlFor="hotel-status">สถานะ</Label>
            <SelectField
              id="hotel-status"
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
          <p className="text-sm">โหลดรายการโรงแรมไม่สำเร็จ</p>
          <Button variant="outline" onClick={() => void refetch()}>
            ลองอีกครั้ง
          </Button>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-4">
          <DataTable
            fill
            caption="โรงแรม"
            columns={COLUMNS}
            rows={data.items}
            getRowKey={(hotel) => hotel.id}
            onRowClick={(hotel) => router.push(`/hotels/${hotel.id}`)}
            sort={tableSort(query)}
            onSortChange={(next) => navigate({ ...querySort(ADMIN_HOTEL_SORTS, next), page: 1 })}
            busy={isPlaceholderData}
            emptyIcon={hasFilters ? <SearchX className="size-6" /> : undefined}
            empty={
              <EmptyState
                message={
                  hasFilters
                    ? "ไม่พบโรงแรมที่ตรงกับตัวกรอง"
                    : me?.role === "ADMIN"
                      ? "ยังไม่มีโรงแรม"
                      : "ยังไม่มีโรงแรมที่มอบหมายให้คุณ"
                }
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
                label="หน้ารายการโรงแรม"
              />
            }
          />
        </div>
      )}
    </div>
  );
}
