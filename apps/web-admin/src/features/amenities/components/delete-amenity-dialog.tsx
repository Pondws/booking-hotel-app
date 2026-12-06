"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import type { AdminAmenity } from "@booking/shared";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@booking/ui/components/alert-dialog";
import { Button } from "@booking/ui/components/button";
import { formErrorMessage } from "@/lib/form-errors";
import { useDeleteAmenity } from "../hooks";

export function usageText(a: AdminAmenity): string {
  if (a.scope === "HOTEL") return a.hotelCount === 0 ? "ยังไม่มีโรงแรมใช้" : `${a.hotelCount} โรงแรม`;
  return a.roomTypeCount === 0 ? "ยังไม่มีประเภทห้องใช้" : `${a.roomTypeCount} ประเภทห้อง`;
}

type DeleteAmenityDialogProps = {
  amenity: AdminAmenity;
  /** Controlled (opened from a table row's ⋮ menu): no trigger button is rendered. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/**
 * Delete an amenity, then go to the catalog. The dialog says where it's in use first. Renders its own Delete
 * button (amenity page header) unless `open` is controlled.
 */
export function DeleteAmenityDialog({ amenity, open: controlledOpen, onOpenChange }: DeleteAmenityDialogProps) {
  const router = useRouter();
  const [ownOpen, setOwnOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : ownOpen;
  const setOpen = (next: boolean) => (isControlled ? onOpenChange?.(next) : setOwnOpen(next));
  const mutation = useDeleteAmenity();
  const inUse = amenity.hotelCount + amenity.roomTypeCount > 0;
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (mutation.isPending) return;
        if (next) mutation.reset();
        setOpen(next);
      }}
    >
      {!isControlled && (
        <AlertDialogTrigger asChild>
          <Button type="button" variant="outline" className="text-destructive">
            <Trash2 className="size-4" aria-hidden />
            ลบ
          </Button>
        </AlertDialogTrigger>
      )}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>ลบ {amenity.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            {inUse
              ? `ตอนนี้ใช้อยู่ใน ${usageText(amenity)} รายการนี้จะถูกเอาออกจากทุกแห่งที่ใช้ และย้อนกลับไม่ได้`
              : "ยังไม่มีที่ใดใช้รายการนี้ การลบย้อนกลับไม่ได้"}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {mutation.isError && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {formErrorMessage(mutation.error)}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={mutation.isPending}>ยกเลิก</AlertDialogCancel>
          <AlertDialogAction
            disabled={mutation.isPending}
            variant="destructive"
            onClick={(event) => {
              // Stay open to show a failure; leave the page on success
              event.preventDefault();
              mutation.mutate(amenity.id, {
                onSuccess: () => {
                  setOpen(false);
                  router.push("/amenities");
                },
              });
            }}
          >
            {mutation.isPending ? "กำลังลบ…" : "ลบ"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
