import { useTranslations } from "next-intl";
import type { Booking } from "@booking/shared";
import { Badge } from "@booking/ui/components/badge";

type Variant = "default" | "secondary" | "outline";

const VARIANTS: Record<Booking["status"], Variant> = {
  PENDING: "secondary",
  CONFIRMED: "default",
  CANCELLED: "outline",
  EXPIRED: "outline",
  COMPLETED: "outline",
  NO_SHOW: "outline",
};

export function BookingStatusBadge({ status }: { status: Booking["status"] }) {
  const t = useTranslations("bookings.status");
  return <Badge variant={VARIANTS[status]}>{t(status)}</Badge>;
}
