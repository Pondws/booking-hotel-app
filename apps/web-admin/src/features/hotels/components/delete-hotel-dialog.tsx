"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2 } from "lucide-react";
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
import { useDeleteHotel } from "../hooks";

type DeleteHotelDialogProps = {
  hotel: { id: string; name: string; hasBookings: boolean };
  /** Controlled (opened from a table row's ⋮ menu): no trigger button is rendered. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/**
 * ADMIN — delete a deactivated hotel (callers show it only when `deletable` and inactive; the API re-checks):
 * removed if it never had a booking, archived otherwise. Then go to the hotel list.
 */
export function DeleteHotelDialog({ hotel, open: controlledOpen, onOpenChange }: DeleteHotelDialogProps) {
  const router = useRouter();
  const [ownOpen, setOwnOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : ownOpen;
  const setOpen = (next: boolean) => (isControlled ? onOpenChange?.(next) : setOwnOpen(next));
  const mutation = useDeleteHotel();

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
            ลบโรงแรม
          </Button>
        </AlertDialogTrigger>
      )}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>ลบ {hotel.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            {hotel.hasBookings
              ? "โรงแรมเคยมีการจอง จึงจะถูกเก็บเข้าคลังแทนการลบจริง: หายจากหลังบ้านทุกหน้า การมอบหมายพนักงานและรายการโปรดของลูกค้าจะถูกนำออก ส่วนประวัติการจอง การชำระเงิน แต้ม และรีวิวของลูกค้ายังอยู่ครบ ย้อนกลับจากหน้านี้ไม่ได้"
              : "ประเภทห้อง ห้องพัก ช่วงราคา โปรโมชัน รูปภาพ และการมอบหมายพนักงานของโรงแรมนี้จะถูกลบไปด้วย และย้อนกลับไม่ได้"}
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
              // Stay open to show a failure (e.g. a booking came in); leave for the list on success
              event.preventDefault();
              mutation.mutate(hotel.id, {
                onSuccess: () => {
                  setOpen(false);
                  router.push("/hotels");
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
