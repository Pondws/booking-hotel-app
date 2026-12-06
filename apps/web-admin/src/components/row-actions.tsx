"use client";

import { EllipsisVertical, Pencil, Trash2 } from "lucide-react";
import { Button } from "@booking/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@booking/ui/components/dropdown-menu";

type RowActionsProps = {
  /** Names the row for screen readers, e.g. the item's name. */
  label: string;
  onEdit?: () => void;
  /** Usually opens a confirm dialog rendered next to this menu. */
  onDelete?: () => void;
};

/**
 * ⋮ menu in the last column of a `DataTable` row: Edit / Delete with icons on the left.
 * Non-modal, so a dialog opened from an item gets focus and pointer events normally.
 */
export function RowActions({ label, onEdit, onDelete }: RowActionsProps) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button type="button" size="icon" variant="ghost" className="size-8" aria-label={`การดำเนินการ ${label}`}>
          <EllipsisVertical className="size-4" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {onEdit && (
          <DropdownMenuItem onSelect={onEdit}>
            <Pencil aria-hidden />
            แก้ไข
          </DropdownMenuItem>
        )}
        {onEdit && onDelete && <DropdownMenuSeparator />}
        {onDelete && (
          <DropdownMenuItem variant="destructive" onSelect={onDelete}>
            <Trash2 aria-hidden />
            ลบ
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Column props for the actions column: narrow, right-aligned, header for screen readers only. */
export const ROW_ACTIONS_COLUMN = {
  id: "actions",
  header: <span className="sr-only">การดำเนินการ</span>,
  className: "w-12 text-right",
} as const;
