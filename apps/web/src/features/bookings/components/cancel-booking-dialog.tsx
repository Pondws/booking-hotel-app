"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Booking } from "@booking/shared";
import { Button } from "@booking/ui/components/button";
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
import { MODAL_SLIDE_UP } from "@/components/modal-motion";
import { useFormat } from "@/features/hotels/format";
import { ApiError } from "@/lib/api";
import { useLocalizeMessage } from "@/lib/form-errors";
import { bookingKeys, useCancelBooking } from "../hooks";

type Props = { booking: Booking; /** True while the dialog is open, so the parent keeps it mounted. */ onActiveChange: (active: boolean) => void };

export function CancelBookingDialog({ booking, onActiveChange }: Props) {
  const t = useTranslations("bookings.cancel");
  const format = useFormat();
  const localize = useLocalizeMessage();
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const cancel = useCancelBooking(booking.hotel.slug);

  const changeOpen = (next: boolean) => {
    setOpen(next);
    onActiveChange(next);
  };

  const onOpenChange = (next: boolean) => {
    if (cancel.isPending) return;
    if (next) cancel.reset();
    else if (cancel.isError) {
      // Refresh only once the message has been read: the booking is no longer cancellable and this dialog unmounts
      void queryClient.invalidateQueries({ queryKey: bookingKeys.detail(booking.code) });
      void queryClient.invalidateQueries({ queryKey: bookingKeys.lists() });
    }
    changeOpen(next);
  };

  const message = cancel.error instanceof ApiError ? localize(cancel.error.message) : t("failed");

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogTrigger asChild>
        <Button variant="outline">{t("trigger")}</Button>
      </AlertDialogTrigger>
      <AlertDialogContent className={MODAL_SLIDE_UP}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("title")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("body", { hotel: booking.hotel.name, code: booking.code })}
            {booking.payment?.status === "SUCCEEDED" &&
              t("refund", { amount: format.money(booking.totalAmount, booking.currency) })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {cancel.isError && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {message}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={cancel.isPending}>{t("keep")}</AlertDialogCancel>
          <AlertDialogAction
            disabled={cancel.isPending}
            onClick={(event) => {
              // Stay open to show a failure; close ourselves on success
              event.preventDefault();
              cancel.mutate(booking.code, { onSuccess: () => changeOpen(false) });
            }}
          >
            {cancel.isPending ? t("cancelling") : t("confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
