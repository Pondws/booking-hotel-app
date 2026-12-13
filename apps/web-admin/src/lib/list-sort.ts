import type { SortDirection } from "@booking/shared";
import type { DataTableSort } from "@booking/ui/components/data-table";

type SortQuery<S extends string> = { sort?: S; dir: SortDirection };

/** A list query's `sort` + `dir` → the `DataTable` `sort` prop. */
export function tableSort<S extends string>({ sort, dir }: SortQuery<S>): DataTableSort | undefined {
  return sort === undefined ? undefined : { id: sort, dir };
}

/** `DataTable` `onSortChange` → the list query's `sort` + `dir` (a column id outside `sorts` clears it). */
export function querySort<S extends string>(sorts: readonly S[], next: DataTableSort | undefined): SortQuery<S> {
  const sort = sorts.find((s) => s === next?.id);
  return sort === undefined || next === undefined ? { sort: undefined, dir: "asc" } : { sort, dir: next.dir };
}

/** Adds `sort` (+ `dir`) to a list URL; nothing when unsorted. */
export function setSortParams(sp: URLSearchParams, q: Partial<SortQuery<string>>): void {
  if (!q.sort) return;
  sp.set("sort", q.sort);
  sp.set("dir", q.dir ?? "asc");
}
