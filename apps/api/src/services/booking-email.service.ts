import { nightsBetween } from "@booking/shared";
import { env } from "../env";
import { fromDbDate } from "../lib/dates";
import { getMailer } from "../lib/mailer";
import { prisma } from "../lib/prisma";

const emailBookingSelect = {
  code: true,
  status: true,
  guestName: true,
  guestEmail: true,
  guests: true,
  checkIn: true,
  checkOut: true,
  totalAmount: true,
  currency: true,
  payments: {
    select: { status: true },
    orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }],
    take: 1,
  },
  room: {
    select: {
      roomType: {
        select: { name: true, hotel: { select: { name: true, address: true, checkInTime: true, checkOutTime: true } } },
      },
    },
  },
};

const thaiDate = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** `2026-12-10` → `10 ธันวาคม 2569` (Buddhist-era year, like the customer site). */
export function formatThaiDate(isoDate: string): string {
  return thaiDate.format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatAmount(amount: number, currency: string): string {
  return new Intl.NumberFormat("th-TH", { style: "currency", currency }).format(amount);
}

function bookingUrl(code: string): string {
  return new URL(`/account/bookings/${encodeURIComponent(code)}`, env.WEB_ORIGINS[0]).toString();
}

type EmailBooking = NonNullable<Awaited<ReturnType<typeof loadBooking>>>;

function loadBooking(code: string) {
  return prisma.booking.findUnique({ where: { code }, select: emailBookingSelect });
}

function stayLines(b: EmailBooking): string[] {
  const checkIn = fromDbDate(b.checkIn);
  const checkOut = fromDbDate(b.checkOut);
  const { hotel } = b.room.roomType;
  return [
    `รหัสการจอง: ${b.code}`,
    `โรงแรม: ${hotel.name}`,
    `ที่อยู่: ${hotel.address}`,
    `ห้อง: ${b.room.roomType.name}`,
    `เช็กอิน: ${formatThaiDate(checkIn)} ตั้งแต่ ${hotel.checkInTime} น.`,
    `เช็กเอาต์: ${formatThaiDate(checkOut)} ก่อน ${hotel.checkOutTime} น.`,
    `จำนวน: ${nightsBetween(checkIn, checkOut)} คืน · ผู้เข้าพัก ${b.guests} คน`,
    `ยอดรวม: ${formatAmount(b.totalAmount.toNumber(), b.currency)}`,
  ];
}

/** Sends one booking email; a failure is logged (booking code + reason only) and never thrown. */
async function deliver(code: string, compose: (b: EmailBooking) => { subject: string; text: string } | null) {
  try {
    const booking = await loadBooking(code);
    if (!booking) return;
    const message = compose(booking);
    if (!message) return;
    await getMailer().send({ to: booking.guestEmail, ...message });
  } catch (err) {
    console.error(`[mail] booking email for ${code} not sent: ${err instanceof Error ? err.message : "unknown error"}`);
  }
}

/** After `settlePayment` confirms the booking. */
export function sendBookingConfirmedEmail(code: string): Promise<void> {
  return deliver(code, (b) =>
    b.status !== "CONFIRMED"
      ? null
      : {
          subject: `ยืนยันการจอง ${b.code} · ${b.room.roomType.hotel.name}`,
          text: [
            `สวัสดีคุณ ${b.guestName}`,
            "",
            "ชำระเงินเรียบร้อยแล้ว การจองของคุณได้รับการยืนยัน",
            "",
            ...stayLines(b),
            "",
            `ดูรายละเอียดหรือยกเลิกการจอง (ยกเลิกได้ก่อนวันเช็กอิน): ${bookingUrl(b.code)}`,
          ].join("\n"),
        },
  );
}

/**
 * After a cancel (customer or staff) and its refund attempt. Only for a booking that was paid for: an unpaid
 * hold the customer dropped needs no email. The staff reason is internal, so it isn't included.
 */
export function sendBookingCancelledEmail(code: string): Promise<void> {
  return deliver(code, (b) => {
    const payment = b.payments[0]?.status;
    if (b.status !== "CANCELLED" || (payment !== "REFUNDED" && payment !== "SUCCEEDED")) return null;
    const amount = formatAmount(b.totalAmount.toNumber(), b.currency);
    return {
      subject: `ยกเลิกการจอง ${b.code} แล้ว · ${b.room.roomType.hotel.name}`,
      text: [
        `สวัสดีคุณ ${b.guestName}`,
        "",
        "การจองนี้ถูกยกเลิกแล้ว",
        "",
        ...stayLines(b),
        "",
        payment === "REFUNDED"
          ? `คืนเงินเต็มจำนวน ${amount} เข้าบัตรที่ใช้ชำระแล้ว (อาจใช้เวลา 5–10 วันทำการกว่าจะเห็นในบัญชี)`
          : `เรากำลังคืนเงินเต็มจำนวน ${amount} เข้าบัตรที่ใช้ชำระ`,
        "",
        `ดูรายละเอียด: ${bookingUrl(b.code)}`,
      ].join("\n"),
    };
  });
}
