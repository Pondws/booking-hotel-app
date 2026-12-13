"use client"

import * as React from "react"
import { ArrowDown, ArrowUp, ArrowUpDown, Inbox } from "lucide-react"
import { cn } from "@booking/ui/lib/utils"
import { Skeleton } from "@booking/ui/components/skeleton"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@booking/ui/components/table"

export type DataTableColumn<T> = {
  /** Stable key for the column (React key). */
  id: string
  header: React.ReactNode
  cell: (row: T) => React.ReactNode
  /** Applied to both the header and the body cells of this column. */
  className?: string
  /** The header becomes a sort button (needs the table's `onSortChange`); the sort key is the column `id`. */
  sortable?: boolean
}

export type DataTableSort = { id: string; dir: "asc" | "desc" }

/** Header click cycle: ascending → descending → off (the list's default order). */
export function nextSort(current: DataTableSort | undefined, id: string): DataTableSort | undefined {
  if (current?.id !== id) return { id, dir: "asc" }
  return current.dir === "asc" ? { id, dir: "desc" } : undefined
}

type DataTableProps<T> = {
  columns: DataTableColumn<T>[]
  rows: T[]
  getRowKey: (row: T) => string
  /** Screen-reader caption describing the table (e.g. "Hotels"). */
  caption?: string
  /** Refetching with previous rows visible: dims the table and sets `aria-busy` (DESIGN.md "Refetching"). */
  busy?: boolean
  /** Shown under the header (centered, with `emptyIcon`) when `rows` is empty. */
  empty?: React.ReactNode
  /** Icon above `empty` (default: an inbox), e.g. a search-x icon for "no results for these filters". */
  emptyIcon?: React.ReactNode
  /** Footer slot under the rows (e.g. the app's `Pagination`); not shown while `rows` is empty. */
  pagination?: React.ReactNode
  /**
   * Full-page list: the table takes the remaining height of a flex-column parent, only the rows
   * scroll (header stays put) and `pagination` sits at the bottom. The parent chain must be
   * height-bounded (e.g. the page's `<main className="md:h-screen …">`).
   */
  fill?: boolean
  /**
   * Makes each row clickable (and focusable — Enter opens it), e.g. to open the row's edit page.
   * Clicks on links, buttons and form controls inside the row keep their own behaviour.
   */
  onRowClick?: (row: T) => void
  /** The current column sort (undefined = the list's default order). */
  sort?: DataTableSort
  /** Makes `sortable` columns' headers clickable; gets the next sort from `nextSort`. */
  onSortChange?: (sort: DataTableSort | undefined) => void
  className?: string
}

function SortIcon({ dir }: { dir: DataTableSort["dir"] | undefined }) {
  const Icon = dir === "asc" ? ArrowUp : dir === "desc" ? ArrowDown : ArrowUpDown
  return <Icon className={cn("size-3.5 shrink-0", !dir && "opacity-50")} aria-hidden />
}

/** Clicks that start on (or inside) these keep their own behaviour instead of opening the row. */
const INTERACTIVE = "a, button, input, select, textarea, label, [role=button], [role=checkbox], [role=combobox]"

function isRowActivation(event: React.MouseEvent<HTMLTableRowElement>) {
  const target = event.target as HTMLElement
  // React events bubble through portals (dialogs opened from the row) — only count clicks inside the row
  if (!event.currentTarget.contains(target)) return false
  if (target.closest(INTERACTIVE)) return false
  // Selecting text in a cell isn't a click
  return !window.getSelection()?.toString()
}

/**
 * Column-driven table for data views. Loading / error states stay with the caller; pass the
 * empty-state copy as `empty` (it differs per view). Pair with `DataTableSkeleton` for the first load.
 */
function DataTable<T>({
  columns,
  rows,
  getRowKey,
  caption,
  busy = false,
  empty,
  pagination,
  emptyIcon,
  fill = false,
  onRowClick,
  sort,
  onSortChange,
  className,
}: DataTableProps<T>) {
  const isEmpty = rows.length === 0
  return (
    <div
      data-slot="data-table"
      aria-busy={busy}
      className={cn(
        // overflow-hidden: the tinted header keeps the rounded corners (scrolling happens in the Table's container)
        "overflow-hidden rounded-lg border bg-card",
        // the Table's own container becomes the bounded scroll area (still scrollable, scrollbar hidden)
        fill &&
          "flex min-h-0 flex-1 flex-col [&>[data-slot=table-container]]:min-h-0 [&>[data-slot=table-container]]:flex-1 [&>[data-slot=table-container]]:overflow-auto [&>[data-slot=table-container]]:[scrollbar-width:none] [&>[data-slot=table-container]::-webkit-scrollbar]:hidden",
        // header only — the empty block below takes the rest
        fill && isEmpty && "[&>[data-slot=table-container]]:flex-none",
        busy && "opacity-60",
        className
      )}
    >
      <Table>
        {caption && <TableCaption className="sr-only">{caption}</TableCaption>}
        <TableHeader
          className={cn(
            // tinted header band: column names read as labels, not data
            "bg-muted [&_th]:text-xs [&_th]:font-medium [&_th]:text-muted-foreground",
            fill &&
              // borders of a sticky row scroll away under border-collapse, so draw the line as a shadow
              "sticky top-0 z-10 [&_th]:shadow-[inset_0_-1px_0_var(--color-border)] [&_tr]:border-b-0"
          )}
        >
          <TableRow>
            {columns.map((column) => {
              const dir = sort?.id === column.id ? sort.dir : undefined
              const sortable = column.sortable && onSortChange
              return (
                <TableHead
                  key={column.id}
                  className={column.className}
                  aria-sort={
                    sortable ? (dir === "asc" ? "ascending" : dir === "desc" ? "descending" : "none") : undefined
                  }
                >
                  {sortable ? (
                    <button
                      type="button"
                      onClick={() => onSortChange(nextSort(sort, column.id))}
                      className={cn(
                        "-mx-1.5 inline-flex items-center gap-1 rounded-sm px-1.5 py-1 transition-colors hover:text-foreground",
                        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                        dir && "text-foreground"
                      )}
                    >
                      {column.header}
                      <SortIcon dir={dir} />
                    </button>
                  ) : (
                    column.header
                  )}
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              key={getRowKey(row)}
              {...(onRowClick && {
                tabIndex: 0,
                className:
                  "cursor-pointer focus-visible:bg-muted/50 focus-visible:outline-none",
                onClick: (event: React.MouseEvent<HTMLTableRowElement>) => {
                  if (isRowActivation(event)) onRowClick(row)
                },
                onKeyDown: (event: React.KeyboardEvent<HTMLTableRowElement>) => {
                  if (event.key === "Enter" && event.target === event.currentTarget) onRowClick(row)
                },
              })}
            >
              {columns.map((column) => (
                <TableCell key={column.id} className={column.className}>
                  {column.cell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {isEmpty && (
        // outside <table> so it can take (and center in) all the space under the header
        <div
          data-slot="data-table-empty"
          className={cn(
            "flex flex-col items-center justify-center gap-3 px-4 py-10 text-center text-sm text-muted-foreground",
            fill && "flex-1"
          )}
        >
          <div className="flex size-12 items-center justify-center rounded-full bg-muted" aria-hidden>
            {emptyIcon ?? <Inbox className="size-6" />}
          </div>
          {empty}
        </div>
      )}
      {pagination && !isEmpty && (
        <div data-slot="data-table-pagination" className="shrink-0 border-t p-2">
          {pagination}
        </div>
      )}
    </div>
  )
}

/** First-load placeholder shaped like a `DataTable` (header + `rows` lines). */
function DataTableSkeleton({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div data-slot="data-table-skeleton" aria-hidden className={cn("space-y-2", className)}>
      <Skeleton className="h-10 w-full" />
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  )
}

export { DataTable, DataTableSkeleton }
