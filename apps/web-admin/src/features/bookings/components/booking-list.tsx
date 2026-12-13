"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ADMIN_BOOKING_SORTS,
  ADMIN_BOOKING_STATUS_FILTERS,
  BOOKING_TZ,
  todayIn,
  type AdminBookingListQuery,
  type AdminBookingStatusFilter,
  type AdminBookingSummary,
} from "@booking/shared";
import { Button } from "@booking/ui/components/button";
import { DataTable, DataTableSkeleton, type DataTableColumn } from "@booking/ui/components/data-table";
import { Input } from "@booking/ui/components/input";
import { Label } from "@booking/ui/components/label";
import { SelectField } from "@booking/ui/components/select-field";
import { Download, Eye, SearchX } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { FilterPopover } from "@/components/filter-popover";
import { Pagination } from "@/components/pagination";
import { ROW_ACTIONS_COLUMN, RowActions } from "@/components/row-actions";
import { HotelFilterSelect } from "@/features/hotels/components/hotel-filter-select";
import { formatDateRange, formatMoney } from "@/features/room-types/format";
import { saveFile } from "@/lib/download";
import { formErrorMessage } from "@/lib/form-errors";
import { querySort, tableSort } from "@/lib/list-sort";
import { useAdminBookings, useExportBookingsCsv } from "../hooks";
import { parseListParams, serializeListParams } from "../list-params";
import { BookingStatusBadge, PaymentStatusBadge, STAGE_LABELS } from "./booking-badges";
import { DateFilterField } from "./date-filter-field";

const STATUS_OPTIONS = ADMIN_BOOKING_STATUS_FILTERS.map((s: AdminBookingStatusFilter) => ({
  value: s,
  label: s === "all" ? "ทุกสถานะ" : STAGE_LABELS[s],
}));

const COLUMNS: DataTableColumn<AdminBookingSummary>[] = [
  {
    id: "code",
    header: "รหัส",
    sortable: true,
    // mono only on the code itself: Geist Mono has no Thai glyphs, so the header "รหัส" would fall back to a system font
    className: "font-medium",
    cell: (b) => (
      <Link href={`/bookings/${b.code}`} className="font-mono hover:underline">
        {b.code}
      </Link>
    ),
  },
  {
    id: "guest",
    header: "ผู้เข้าพัก",
    sortable: true,
    cell: (b) => (
      <div className="min-w-0">
        <p className="truncate">{b.guestName}</p>
        <p className="truncate text-xs text-muted-foreground">{b.guestEmail}</p>
      </div>
    ),
  },
  {
    id: "room",
    header: "โรงแรม / ห้อง",
    sortable: true,
    cell: (b) => (
      <div className="min-w-0">
        <p className="truncate">{b.hotel.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {b.roomType.name} · ห้อง {b.room.number}
        </p>
      </div>
    ),
  },
  {
    id: "stay",
    header: "วันที่เข้าพัก",
    sortable: true,
    className: "tabular-nums",
    cell: (b) => (
      <div>
        <p className="whitespace-nowrap">{formatDateRange(b.checkIn, b.checkOut)}</p>
        <p className="text-xs text-muted-foreground">{b.nights} คืน</p>
      </div>
    ),
  },
  {
    id: "status",
    header: "สถานะ",
    sortable: true,
    cell: (b) => <BookingStatusBadge status={b.status} checkedIn={b.checkedIn} />,
  },
  {
    // not sortable: the latest of many payment attempts (the API can't order by it)
    id: "payment",
    header: "การชำระเงิน",
    cell: (b) => <PaymentStatusBadge status={b.paymentStatus} bookingStatus={b.status} />,
  },
  {
    id: "total",
    header: "ยอดรวม",
    sortable: true,
    className: "text-right font-semibold tabular-nums",
    cell: (b) => formatMoney(b.totalAmount, b.currency),
  },
  { ...ROW_ACTIONS_COLUMN, cell: (b) => <BookingRowActions booking={b} /> },
];

/** Check-in/out, cancel… need the detail page (they depend on the booking's can* flags), so the menu opens it. */
function BookingRowActions({ booking }: { booking: AdminBookingSummary }) {
  const router = useRouter();
  return (
    <RowActions
      label={booking.code}
      editLabel="ดูรายละเอียด"
      editIcon={Eye}
      onEdit={() => router.push(`/bookings/${booking.code}`)}
    />
  );
}

export function BookingList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = parseListParams(new URLSearchParams(searchParams.toString()));
  const { data, isPending, isError, isPlaceholderData, refetch } = useAdminBookings(query);
  const exportCsv = useExportBookingsCsv();

  const navigate = (next: Partial<AdminBookingListQuery>) =>
    router.push(`${pathname}${serializeListParams({ ...query, ...next, page: 1 })}`);
  const filterCount = [
    query.hotelId !== undefined,
    query.status !== "all",
    query.from !== undefined || query.to !== undefined,
  ].filter(Boolean).length;
  const hasFilters = filterCount > 0 || query.q !== undefined;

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
            navigate({ q: typeof value === "string" && value.trim() ? value.trim() : undefined });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="booking-search">ค้นหา</Label>
            <Input
              id="booking-search"
              name="q"
              placeholder="รหัส ชื่อ หรืออีเมล"
              defaultValue={query.q ?? ""}
            />
          </div>
          <Button type="submit" variant="outline">
            ค้นหา
          </Button>
        </form>
        <FilterPopover
          activeCount={filterCount}
          onClear={() => navigate({ hotelId: undefined, status: "all", from: undefined, to: undefined })}
        >
          <div className="space-y-2">
            <Label htmlFor="booking-hotel">โรงแรม</Label>
            <HotelFilterSelect
              id="booking-hotel"
              className="w-full"
              value={query.hotelId}
              onChange={(hotelId) => navigate({ hotelId })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="booking-status">สถานะ</Label>
            <SelectField
              id="booking-status"
              className="w-full"
              options={STATUS_OPTIONS}
              value={query.status}
              onValueChange={(status) => navigate({ status })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="booking-dates">วันที่เข้าพัก</Label>
            <DateFilterField
              id="booking-dates"
              className="w-full"
              value={{ from: query.from, to: query.to }}
              onChange={({ from, to }) => navigate({ from, to })}
            />
          </div>
        </FilterPopover>
        <div className="ml-auto flex flex-col items-end gap-1">
          <Button
            type="button"
            variant="outline"
            disabled={exportCsv.isPending}
            onClick={() => {
              const { hotelId, status, from, to, q } = query;
              exportCsv.mutate(
                { hotelId, status, from, to, q },
                { onSuccess: (blob) => saveFile(blob, `bookings-${todayIn(BOOKING_TZ)}.csv`) },
              );
            }}
          >
            <Download className="size-4" aria-hidden />
            {exportCsv.isPending ? "กำลังส่งออก…" : "ส่งออก CSV"}
          </Button>
          {exportCsv.isError && (
            <p role="alert" className="max-w-xs text-right text-sm text-destructive">
              {formErrorMessage(exportCsv.error)}
            </p>
          )}
        </div>
      </div>

      {isPending ? (
        <DataTableSkeleton />
      ) : isError ? (
        <div role="alert" className="space-y-2">
          <p className="text-sm">โหลดรายการการจองไม่สำเร็จ</p>
          <Button variant="outline" onClick={() => void refetch()}>
            ลองอีกครั้ง
          </Button>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-4">
          <DataTable
            fill
            caption="การจอง"
            columns={COLUMNS}
            rows={data.items}
            getRowKey={(b) => b.code}
            onRowClick={(b) => router.push(`/bookings/${b.code}`)}
            sort={tableSort(query)}
            onSortChange={(next) => navigate(querySort(ADMIN_BOOKING_SORTS, next))}
            busy={isPlaceholderData}
            emptyIcon={hasFilters ? <SearchX className="size-6" /> : undefined}
            empty={
              <EmptyState
                message={hasFilters ? "ไม่พบการจองที่ตรงกับตัวกรอง" : "ยังไม่มีการจอง"}
                clearHref={hasFilters ? pathname : undefined}
                clearLabel="ล้างตัวกรอง"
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
                label="หน้ารายการการจอง"
              />
            }
          />
        </div>
      )}
    </div>
  );
}
