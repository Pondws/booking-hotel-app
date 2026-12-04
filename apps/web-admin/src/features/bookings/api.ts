import {
  adminBookingListSchema,
  adminBookingRoomOptionListSchema,
  adminBookingSchema,
  type AdminBookingExportQuery,
  type AdminBookingListQuery,
  type CancelBookingInput,
} from "@booking/shared";
import { request, requestFile } from "@/lib/api";

const one = (code: string) => `/api/admin/bookings/${encodeURIComponent(code)}`;

export function fetchAdminBookings(query: AdminBookingListQuery) {
  return request(adminBookingListSchema, { method: "GET", url: "/api/admin/bookings", params: query });
}

/** Every booking matching the list's filters, as a CSV file (up to ADMIN_BOOKING_EXPORT_MAX). */
export function exportAdminBookingsCsv(query: AdminBookingExportQuery) {
  return requestFile({ method: "GET", url: "/api/admin/bookings/export", params: query, timeout: 60_000 });
}

export function fetchAdminBooking(code: string) {
  return request(adminBookingSchema, { method: "GET", url: one(code) });
}

export function fetchBookingRoomOptions(code: string) {
  return request(adminBookingRoomOptionListSchema, { method: "GET", url: `${one(code)}/rooms` });
}

export function checkInBooking(code: string) {
  return request(adminBookingSchema, { method: "POST", url: `${one(code)}/check-in` });
}

export function checkOutBooking(code: string) {
  return request(adminBookingSchema, { method: "POST", url: `${one(code)}/check-out` });
}

export function markBookingNoShow(code: string) {
  return request(adminBookingSchema, { method: "POST", url: `${one(code)}/no-show` });
}

export function cancelBooking(code: string, input: CancelBookingInput) {
  return request(adminBookingSchema, { method: "POST", url: `${one(code)}/cancel`, data: input });
}

export function moveBookingRoom(code: string, roomId: string) {
  return request(adminBookingSchema, { method: "PUT", url: `${one(code)}/room`, data: { roomId } });
}
