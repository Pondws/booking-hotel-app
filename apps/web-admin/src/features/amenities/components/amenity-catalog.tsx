"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { SearchX } from "lucide-react";
import type { AdminAmenity, AmenityScope } from "@booking/shared";
import { Badge } from "@booking/ui/components/badge";
import { Button } from "@booking/ui/components/button";
import { DataTable, DataTableSkeleton, type DataTableColumn } from "@booking/ui/components/data-table";
import { Input } from "@booking/ui/components/input";
import { Label } from "@booking/ui/components/label";
import { SelectField, type SelectOption } from "@booking/ui/components/select-field";
import { FilterPopover } from "@/components/filter-popover";
import { Pagination } from "@/components/pagination";
import { formErrorMessage } from "@/lib/form-errors";
import { useClientPagination } from "@/lib/use-client-pagination";
import { useClientSort, type SortValues } from "@/lib/use-client-sort";
import { useAmenities } from "../hooks";
import { ROW_ACTIONS_COLUMN, RowActions } from "@/components/row-actions";
import { DeleteAmenityDialog, usageText } from "./delete-amenity-dialog";
import { SCOPE_LABEL } from "./scope-label";

type ScopeFilter = AmenityScope | "all";

const SCOPE_OPTIONS: SelectOption<ScopeFilter>[] = [
  { value: "all", label: "ทั้งหมด" },
  { value: "HOTEL", label: SCOPE_LABEL.HOTEL },
  { value: "ROOM", label: SCOPE_LABEL.ROOM },
];

const COLUMNS: DataTableColumn<AdminAmenity>[] = [
  {
    id: "name",
    header: "ชื่อ",
    className: "font-medium",
    cell: (a) => (
      <Link href={`/amenities/${a.id}`} className="hover:underline">
        {a.name}
      </Link>
    ),
  },
  {
    id: "code",
    header: "รหัส",
    cell: (a) => <code className="font-mono text-sm text-muted-foreground">{a.code}</code>,
  },
  {
    id: "scope",
    header: "ใช้กับ",
    cell: (a) => <Badge variant={a.scope === "HOTEL" ? "info" : "violet"}>{SCOPE_LABEL[a.scope]}</Badge>,
  },
  { id: "usage", header: "ใช้งานอยู่", className: "text-muted-foreground", cell: usageText },
  { ...ROW_ACTIONS_COLUMN, cell: (a) => <AmenityRowActions amenity={a} /> },
];

const SORT_VALUES: SortValues<AdminAmenity> = {
  name: (a) => a.name,
  code: (a) => a.code,
  scope: (a) => SCOPE_LABEL[a.scope],
  usage: (a) => (a.scope === "HOTEL" ? a.hotelCount : a.roomTypeCount),
};

function AmenityRowActions({ amenity }: { amenity: AdminAmenity }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      <RowActions
        label={amenity.name}
        onEdit={() => router.push(`/amenities/${amenity.id}`)}
        onDelete={() => setDeleting(true)}
      />
      <DeleteAmenityDialog amenity={amenity} open={deleting} onOpenChange={setDeleting} />
    </>
  );
}

/** ADMIN — the amenity catalog the hotel / room type forms pick from. Each one opens its own page. */
export function AmenityCatalog() {
  const router = useRouter();
  const [scope, setScope] = useState<ScopeFilter>("all");
  const { data, isPending, isError, error, refetch, isFetching } = useAmenities(
    scope === "all" ? undefined : scope,
  );
  const [search, setSearch] = useState("");
  const needle = search.trim().toLocaleLowerCase("th");
  const matching = useMemo(
    () =>
      needle === ""
        ? data
        : data?.filter((a) => a.name.toLocaleLowerCase("th").includes(needle) || a.code.includes(needle)),
    [data, needle],
  );
  const { sortedRows, sort, setSort, sortable } = useClientSort(matching, SORT_VALUES);
  const { pageRows, setPage, paginationProps } = useClientPagination(sortedRows);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div role="search" className="space-y-2">
          <Label htmlFor="amenity-search">ค้นหา</Label>
          <Input
            id="amenity-search"
            type="search"
            placeholder="ชื่อหรือรหัส"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <FilterPopover
          inline
          activeCount={scope !== "all" ? 1 : 0}
          onClear={() => {
            setScope("all");
            setPage(1);
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="amenity-scope-filter">ใช้กับ</Label>
            <SelectField
              id="amenity-scope-filter"
              className="w-full lg:w-40"
              options={SCOPE_OPTIONS}
              value={scope}
              onValueChange={(next) => {
                setScope(next);
                setPage(1);
              }}
            />
          </div>
        </FilterPopover>
      </div>

      {isPending ? (
        <DataTableSkeleton />
      ) : isError ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-destructive">{formErrorMessage(error)}</span>
          <Button type="button" size="sm" variant="outline" onClick={() => void refetch()}>
            ลองอีกครั้ง
          </Button>
        </div>
      ) : (
        <DataTable
          fill
          caption="สิ่งอำนวยความสะดวก"
          columns={sortable(COLUMNS)}
          rows={pageRows}
          getRowKey={(a) => a.id}
          onRowClick={(a) => router.push(`/amenities/${a.id}`)}
          sort={sort}
          onSortChange={(next) => {
            setSort(next);
            setPage(1);
          }}
          busy={isFetching}
          emptyIcon={needle !== "" ? <SearchX className="size-6" /> : undefined}
          empty={
            needle !== ""
              ? "ไม่พบสิ่งอำนวยความสะดวกที่ตรงกับคำค้นหา"
              : scope === "all"
                ? "ยังไม่มีสิ่งอำนวยความสะดวกในระบบ"
                : `ยังไม่มีสิ่งอำนวยความสะดวกของ${SCOPE_LABEL[scope]}`
          }
          pagination={
            <Pagination
              {...paginationProps}
              label="หน้ารายการสิ่งอำนวยความสะดวก"
            />
          }
        />
      )}
    </div>
  );
}
