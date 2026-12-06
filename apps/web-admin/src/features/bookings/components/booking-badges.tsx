import type { AdminBookingStatusFilter, BookingStatus, PaymentStatus } from "@booking/shared";
import { Badge } from "@booking/ui/components/badge";

export type BookingStage = Exclude<AdminBookingStatusFilter, "all">;

export const STAGE_LABELS: Record<BookingStage, string> = {
  PENDING: "รอชำระเงิน",
  CONFIRMED: "รอเข้าพัก",
  CHECKED_IN: "เข้าพักอยู่",
  COMPLETED: "เช็คเอาท์แล้ว",
  CANCELLED: "ยกเลิกแล้ว",
  EXPIRED: "หมดเวลาชำระ",
  NO_SHOW: "ไม่มาเข้าพัก",
};

type StatusVariant = "success" | "warning" | "info" | "danger" | "violet" | "orange";

const STAGE_VARIANTS: Record<BookingStage, StatusVariant> = {
  PENDING: "warning",
  CONFIRMED: "info",
  CHECKED_IN: "success",
  COMPLETED: "violet",
  CANCELLED: "danger",
  EXPIRED: "orange",
  NO_SHOW: "danger",
};

const PAYMENT_VARIANTS: Record<PaymentStatus, StatusVariant> = {
  PENDING: "warning",
  SUCCEEDED: "success",
  FAILED: "danger",
  REFUNDED: "info",
};

/** "Checked in" isn't a DB status: it is CONFIRMED with `checkedInAt`. */
export function stageOf(status: BookingStatus, checkedIn: boolean): BookingStage {
  return status === "CONFIRMED" && checkedIn ? "CHECKED_IN" : status;
}

export function BookingStatusBadge({ status, checkedIn }: { status: BookingStatus; checkedIn: boolean }) {
  const stage = stageOf(status, checkedIn);
  return <Badge variant={STAGE_VARIANTS[stage]}>{STAGE_LABELS[stage]}</Badge>;
}

export const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  PENDING: "รอชำระ",
  SUCCEEDED: "ชำระแล้ว",
  FAILED: "ชำระไม่สำเร็จ",
  REFUNDED: "คืนเงินแล้ว",
};

/** A paid booking that is cancelled means the refund failed — it needs checking. */
export function needsRefund(status: BookingStatus, payment: PaymentStatus | null): boolean {
  return status === "CANCELLED" && payment === "SUCCEEDED";
}

export function PaymentStatusBadge({ status, bookingStatus }: { status: PaymentStatus | null; bookingStatus: BookingStatus }) {
  if (needsRefund(bookingStatus, status)) return <Badge variant="destructive">คืนเงินไม่สำเร็จ</Badge>;
  if (status === null) return <Badge variant="orange">ยังไม่ชำระ</Badge>;
  return <Badge variant={PAYMENT_VARIANTS[status]}>{PAYMENT_LABELS[status]}</Badge>;
}
