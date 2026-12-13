import { useMemo, useState } from "react";
import type { DataTableColumn, DataTableSort } from "@booking/ui/components/data-table";

export type SortValue = string | number | boolean | null;

/** Column id → the value a row sorts by (null sorts last in both directions). */
export type SortValues<T> = Partial<Record<string, (row: T) => SortValue>>;

const collator = new Intl.Collator("th", { numeric: true, sensitivity: "base" });

function compare(a: SortValue, b: SortValue): number {
  if (typeof a === "string" && typeof b === "string") return collator.compare(a, b);
  return Number(a) - Number(b);
}

/**
 * Column sort for a list the API returns whole (amenities, room types, rate periods, promotions) —
 * sort before `useClientPagination`, and reset its page when the sort changes. Unsorted keeps the API's order.
 */
export function useClientSort<T>(rows: readonly T[] | undefined, sortValues: SortValues<T>) {
  const [sort, setSort] = useState<DataTableSort | undefined>(undefined);
  const valueOf = sort ? sortValues[sort.id] : undefined;

  const sortedRows = useMemo(() => {
    if (!rows || !sort || !valueOf) return rows;
    const sign = sort.dir === "asc" ? 1 : -1;
    // Array.prototype.sort is stable: ties keep the API's order
    return [...rows].sort((x, y) => {
      const a = valueOf(x);
      const b = valueOf(y);
      if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
      return sign * compare(a, b);
    });
  }, [rows, sort, valueOf]);

  /** Marks the columns that have a sort value as sortable. */
  const sortable = (columns: DataTableColumn<T>[]): DataTableColumn<T>[] =>
    columns.map((c) => (sortValues[c.id] ? { ...c, sortable: true } : c));

  return { sortedRows, sort, setSort, sortable };
}
