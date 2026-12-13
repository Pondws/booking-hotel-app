"use client";

import type { ReactNode } from "react";
import type { AdminHotel, HotelDeleteBlocker } from "@booking/shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@booking/ui/components/card";
import { useMe } from "@/features/auth/hooks";
import { DeleteHotelDialog } from "./delete-hotel-dialog";
import { HotelStatusBadge } from "./hotel-list";
import { HotelStatusDialog } from "./hotel-status-dialog";

/** Title block for the hotel page header (left side of `HotelForm`'s header). */
export function HotelHeading({ hotel }: { hotel: AdminHotel }) {
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{hotel.name}</h1>
        <HotelStatusBadge isActive={hotel.isActive} />
      </div>
      <p className="text-sm text-muted-foreground">
        {hotel.city} · <span className="font-mono">{hotel.slug}</span>
      </p>
    </div>
  );
}

const BLOCKER_TEXT: Record<HotelDeleteBlocker, string> = {
  ACTIVE_BOOKINGS: "ยังมีการจองที่ยังไม่จบ (รอชำระเงิน รอเข้าพัก หรือเข้าพักอยู่)",
  PENDING_REFUND: "มีการจองที่ยกเลิกแล้วแต่คืนเงินยังไม่สำเร็จ",
  OPEN_SUPPORT: "มีข้อความจากลูกค้าที่ยังไม่ได้ตอบ",
};

/** Why the hotel can't be deleted yet, or what deleting it will do. */
function deleteHint(hotel: AdminHotel): ReactNode {
  if (hotel.isActive) return "ต้องปิดใช้งานโรงแรมก่อนจึงจะลบได้";
  if (!hotel.deletable) {
    return (
      <>
        ยังลบไม่ได้ เพราะ
        <ul className="mt-1 list-disc pl-5">
          {hotel.deleteBlockers.map((b) => (
            <li key={b}>{BLOCKER_TEXT[b]}</li>
          ))}
        </ul>
      </>
    );
  }
  return hotel.hasBookings
    ? "ลบได้ โรงแรมจะถูกเก็บเข้าคลัง หายจากหลังบ้าน แต่ประวัติการจองของลูกค้ายังอยู่ครบ"
    : "ลบได้ ยังไม่เคยมีการจอง ข้อมูลของโรงแรมจะถูกลบทั้งหมด";
}

/**
 * ADMIN only — Deactivate / Reactivate, and Delete once deactivated with nothing in `deleteBlockers`; at the
 * bottom of the details tab (kept out of the form header).
 */
export function HotelStatusCard({ hotel }: { hotel: AdminHotel }) {
  const { data: me } = useMe();
  if (me?.role !== "ADMIN") return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>สถานะโรงแรม</CardTitle>
        <CardDescription>
          {hotel.isActive
            ? "เปิดใช้งานอยู่ ลูกค้าค้นหาและจองโรงแรมนี้ได้"
            : "ปิดใช้งานอยู่ ลูกค้าค้นหาและจองโรงแรมนี้ไม่ได้"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <HotelStatusDialog hotel={hotel} />
          {hotel.deletable && !hotel.isActive && <DeleteHotelDialog hotel={hotel} />}
        </div>
        <div className="text-sm text-muted-foreground">{deleteHint(hotel)}</div>
      </CardContent>
    </Card>
  );
}
