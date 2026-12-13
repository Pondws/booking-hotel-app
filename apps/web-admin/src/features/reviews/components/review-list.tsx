"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Star } from "lucide-react";
import {
  ADMIN_REVIEW_SORTS,
  ADMIN_REVIEW_VISIBILITY_FILTERS,
  type AdminReview,
  type AdminReviewListQuery,
  type AdminReviewVisibilityFilter,
} from "@booking/shared";
import { Badge } from "@booking/ui/components/badge";
import { Button } from "@booking/ui/components/button";
import { DataTable, DataTableSkeleton, type DataTableColumn } from "@booking/ui/components/data-table";
import { Label } from "@booking/ui/components/label";
import { SelectField } from "@booking/ui/components/select-field";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { FilterPopover } from "@/components/filter-popover";
import { Pagination } from "@/components/pagination";
import { formatDateTime } from "@/features/audit-logs/format";
import { HotelFilterSelect } from "@/features/hotels/components/hotel-filter-select";
import { querySort, tableSort } from "@/lib/list-sort";
import { useAdminReviews } from "../hooks";
import { parseListParams, serializeListParams } from "../list-params";
import { ROW_ACTIONS_COLUMN } from "@/components/row-actions";
import { ReviewRowActions } from "./review-visibility-dialog";

const VISIBILITY_LABELS: Record<AdminReviewVisibilityFilter, string> = {
  all: "ทุกสถานะ",
  visible: "แสดงอยู่",
  hidden: "ซ่อนแล้ว",
};

const VISIBILITY_OPTIONS = ADMIN_REVIEW_VISIBILITY_FILTERS.map((v) => ({ value: v, label: VISIBILITY_LABELS[v] }));

const ALL_RATINGS = "all";
const RATING_OPTIONS = [
  { value: ALL_RATINGS, label: "ทุกคะแนน" },
  ...[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} ดาว` })),
];

const COLUMNS: DataTableColumn<AdminReview>[] = [
  {
    id: "review",
    header: "รีวิว",
    sortable: true,
    cell: (r) => (
      <div className="min-w-0 max-w-md space-y-1">
        <p className="flex items-center gap-1 font-medium tabular-nums">
          <Star className="size-4 fill-primary text-primary" aria-hidden />
          <span>
            {r.rating}
            <span className="sr-only"> จาก 5 ดาว</span>
          </span>
        </p>
        {r.comment ? (
          <p className="line-clamp-3 whitespace-pre-line text-sm">{r.comment}</p>
        ) : (
          <p className="text-sm text-muted-foreground">ไม่มีความเห็น</p>
        )}
      </div>
    ),
  },
  {
    id: "guest",
    header: "ผู้เข้าพัก",
    sortable: true,
    cell: (r) => (
      <div className="min-w-0">
        <p className="truncate">{r.guestName}</p>
        <Link href={`/bookings/${r.bookingCode}`} className="font-mono text-xs text-muted-foreground hover:underline">
          {r.bookingCode}
        </Link>
      </div>
    ),
  },
  { id: "hotel", header: "โรงแรม", sortable: true, cell: (r) => <span className="truncate">{r.hotel.name}</span> },
  {
    id: "createdAt",
    header: "วันที่รีวิว",
    sortable: true,
    className: "whitespace-nowrap tabular-nums",
    cell: (r) => formatDateTime(r.createdAt),
  },
  {
    id: "status",
    header: "สถานะ",
    sortable: true,
    cell: (r) =>
      r.isHidden ? <Badge variant="orange">ซ่อนแล้ว</Badge> : <Badge variant="success">แสดงอยู่</Badge>,
  },
  { ...ROW_ACTIONS_COLUMN, cell: (r) => <ReviewRowActions review={r} /> },
];

export function ReviewList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = parseListParams(new URLSearchParams(searchParams.toString()));
  const { data, isPending, isError, isPlaceholderData, refetch } = useAdminReviews(query);

  const navigate = (next: Partial<AdminReviewListQuery>) =>
    router.push(`${pathname}${serializeListParams({ ...query, ...next, page: 1 })}`);
  const filterCount = [query.hotelId !== undefined, query.visibility !== "all", query.rating !== undefined].filter(
    Boolean,
  ).length;
  const hasFilters = filterCount > 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <FilterPopover
          activeCount={filterCount}
          onClear={() => navigate({ hotelId: undefined, visibility: "all", rating: undefined })}
        >
          <div className="space-y-2">
            <Label htmlFor="review-hotel">โรงแรม</Label>
            <HotelFilterSelect
              id="review-hotel"
              className="w-full"
              value={query.hotelId}
              onChange={(hotelId) => navigate({ hotelId })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="review-rating">คะแนน</Label>
            <SelectField
              id="review-rating"
              className="w-full"
              options={RATING_OPTIONS}
              value={query.rating === undefined ? ALL_RATINGS : String(query.rating)}
              onValueChange={(v) => navigate({ rating: v === ALL_RATINGS ? undefined : Number(v) })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="review-visibility">สถานะ</Label>
            <SelectField
              id="review-visibility"
              className="w-full"
              options={VISIBILITY_OPTIONS}
              value={query.visibility}
              onValueChange={(visibility) => navigate({ visibility })}
            />
          </div>
        </FilterPopover>
      </div>

      {isPending ? (
        <DataTableSkeleton />
      ) : isError ? (
        <div role="alert" className="space-y-2">
          <p className="text-sm">โหลดรายการรีวิวไม่สำเร็จ</p>
          <Button variant="outline" onClick={() => void refetch()}>
            ลองอีกครั้ง
          </Button>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-4">
          <DataTable
            fill
            caption="รีวิว"
            columns={COLUMNS}
            rows={data.items}
            getRowKey={(r) => r.id}
            sort={tableSort(query)}
            onSortChange={(next) => navigate(querySort(ADMIN_REVIEW_SORTS, next))}
            busy={isPlaceholderData}
            emptyIcon={hasFilters ? <SearchX className="size-6" /> : undefined}
            empty={
              <EmptyState
                message={hasFilters ? "ไม่พบรีวิวที่ตรงกับตัวกรอง" : "ยังไม่มีรีวิว"}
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
                label="หน้ารายการรีวิว"
              />
            }
          />
        </div>
      )}
    </div>
  );
}
