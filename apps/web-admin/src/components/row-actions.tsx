"use client";

import { EllipsisVertical, Pencil, Trash2, type LucideIcon } from "lucide-react";
import { Button } from "@booking/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@booking/ui/components/dropdown-menu";

export type RowAction = {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  destructive?: boolean;
};

type RowActionsProps = {
  /** Names the row for screen readers, e.g. the item's name. */
  label: string;
  /** First item (Pencil icon). */
  onEdit?: () => void;
  /** Label of the edit item, e.g. "ดูรายละเอียด" for read-mostly rows. */
  editLabel?: string;
  editIcon?: LucideIcon;
  /** Items between Edit and Delete (e.g. hide / reply — usually open a dialog next to this menu). */
  actions?: RowAction[];
  /** Last item, after a separator (Trash icon, destructive). Usually opens a confirm dialog. */
  onDelete?: () => void;
};

/**
 * ⋮ menu in the last column of a `DataTable` row; icons sit left of each label.
 * Non-modal, so a dialog opened from an item gets focus and pointer events normally.
 */
export function RowActions({
  label,
  onEdit,
  editLabel = "แก้ไข",
  editIcon: EditIcon = Pencil,
  actions = [],
  onDelete,
}: RowActionsProps) {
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
            <EditIcon aria-hidden />
            {editLabel}
          </DropdownMenuItem>
        )}
        {actions.map(({ label: actionLabel, icon: Icon, onSelect, destructive }) => (
          <DropdownMenuItem key={actionLabel} variant={destructive ? "destructive" : "default"} onSelect={onSelect}>
            <Icon aria-hidden />
            {actionLabel}
          </DropdownMenuItem>
        ))}
        {onDelete && (
          <>
            {(onEdit || actions.length > 0) && <DropdownMenuSeparator />}
            <DropdownMenuItem variant="destructive" onSelect={onDelete}>
              <Trash2 aria-hidden />
              ลบ
            </DropdownMenuItem>
          </>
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
