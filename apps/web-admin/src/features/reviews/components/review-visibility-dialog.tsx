"use client";

import { useState } from "react";
import type { AdminReview } from "@booking/shared";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@booking/ui/components/alert-dialog";
import { Eye, EyeOff } from "lucide-react";
import { RowActions } from "@/components/row-actions";
import { formErrorMessage } from "@/lib/form-errors";
import { useSetReviewVisibility } from "../hooks";

/** Hide a visible review or show a hidden one — row ⋮ menu → this confirm, which says what changes for guests. */
export function ReviewRowActions({ review }: { review: AdminReview }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <RowActions
        label={`รีวิวของ ${review.guestName}`}
        actions={[
          review.isHidden
            ? { label: "แสดงรีวิว", icon: Eye, onSelect: () => setOpen(true) }
            : { label: "ซ่อนรีวิว", icon: EyeOff, onSelect: () => setOpen(true), destructive: true },
        ]}
      />
      <ReviewVisibilityDialog review={review} open={open} onOpenChange={setOpen} />
    </>
  );
}

function ReviewVisibilityDialog({
  review,
  open,
  onOpenChange: setOpen,
}: {
  review: AdminReview;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const mutation = useSetReviewVisibility(review.id);
  const hide = !review.isHidden;
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (mutation.isPending) return;
        if (next) mutation.reset();
        setOpen(next);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{hide ? "ซ่อนรีวิวนี้?" : "แสดงรีวิวนี้อีกครั้ง?"}</AlertDialogTitle>
          <AlertDialogDescription>
            {hide
              ? `รีวิวของ ${review.guestName} จะไม่แสดงในหน้าโรงแรม ${review.hotel.name} และไม่นับในคะแนนเฉลี่ย`
              : `รีวิวของ ${review.guestName} จะกลับมาแสดงในหน้าโรงแรม ${review.hotel.name} และนับในคะแนนเฉลี่ย`}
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
            variant={hide ? "destructive" : "default"}
            onClick={(event) => {
              // Stay open to show a failure
              event.preventDefault();
              mutation.mutate({ isHidden: hide }, { onSuccess: () => setOpen(false) });
            }}
          >
            {mutation.isPending ? "กำลังบันทึก…" : hide ? "ซ่อน" : "แสดง"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
