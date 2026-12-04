import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import type { BookingStatus, PaymentStatus } from "../generated/prisma/client";
import { Prisma } from "../generated/prisma/client";
import { setMailer, type MailMessage } from "../lib/mailer";
import { prisma } from "../lib/prisma";
import { addBooking, cleanupCatalogFixtures, clearBookings, createCatalogFixture, type CatalogFixture } from "../test/catalog-fixtures";
import {
  formatAmount,
  formatThaiDate,
  sendBookingCancelledEmail,
  sendBookingConfirmedEmail,
} from "./booking-email.service";

const LABEL = "booking-email";

test("Thai dates use the Buddhist-era year; amounts the currency", () => {
  assert.equal(formatThaiDate("2026-12-10"), "10 ธันวาคม 2569");
  assert.equal(formatAmount(3000, "THB"), "฿3,000.00");
});

describe("booking emails", () => {
  let fx: CatalogFixture;
  const sent: MailMessage[] = [];

  /** A booking (฿4,500, 2030-03-01 → 03) with its latest payment in `payment` (none when null). */
  const booking = async (status: BookingStatus, payment: PaymentStatus | null) => {
    const roomId = fx.roomTypes[0]?.roomIds[0];
    assert.ok(roomId);
    const b = await addBooking(fx, roomId, "2030-03-01", "2030-03-03", status);
    await prisma.booking.update({ where: { id: b.id }, data: { totalAmount: new Prisma.Decimal(4500), guests: 2 } });
    if (payment) {
      await prisma.payment.create({
        data: { bookingId: b.id, amount: new Prisma.Decimal(4500), currency: "THB", provider: "mock", status: payment },
      });
    }
    return b.code;
  };

  before(async () => {
    await cleanupCatalogFixtures(LABEL);
    fx = await createCatalogFixture(LABEL, { roomTypes: [{ name: "Deluxe", capacity: 2, basePrice: 1500, rooms: 1 }] });
  });
  beforeEach(async () => {
    await clearBookings(fx);
    sent.length = 0;
    setMailer({ send: async (m) => void sent.push(m) });
  });
  after(() => cleanupCatalogFixtures(LABEL));

  test("confirmed: the stay, the total and a link to the booking, to the guest", async () => {
    const code = await booking("CONFIRMED", "SUCCEEDED");
    await sendBookingConfirmedEmail(code);

    assert.equal(sent.length, 1);
    const [mail] = sent;
    assert.equal(mail?.to, "guest@test.local");
    assert.equal(mail?.subject, `ยืนยันการจอง ${code} · ${fx.name}`);
    for (const line of [
      "สวัสดีคุณ Fixture Guest",
      `รหัสการจอง: ${code}`,
      "ห้อง: Deluxe",
      "เช็กอิน: 1 มีนาคม 2573 ตั้งแต่ 14:00 น.",
      "เช็กเอาต์: 3 มีนาคม 2573 ก่อน 12:00 น.",
      "จำนวน: 2 คืน · ผู้เข้าพัก 2 คน",
      "ยอดรวม: ฿4,500.00",
      `/account/bookings/${code}`,
    ]) {
      assert.ok(mail?.text.includes(line), `missing "${line}"`);
    }
  });

  test("confirmed: nothing for a booking that isn't CONFIRMED", async () => {
    await sendBookingConfirmedEmail(await booking("EXPIRED", "REFUNDED"));
    assert.equal(sent.length, 0);
  });

  test("cancelled: says whether the refund is done or on its way", async () => {
    await sendBookingCancelledEmail(await booking("CANCELLED", "REFUNDED"));
    assert.match(sent[0]?.text ?? "", /คืนเงินเต็มจำนวน ฿4,500\.00 เข้าบัตรที่ใช้ชำระแล้ว/);

    // The refund failed for now (reconciliation retries it): the charge is still SUCCEEDED
    await sendBookingCancelledEmail(await booking("CANCELLED", "SUCCEEDED"));
    assert.match(sent[1]?.text ?? "", /เรากำลังคืนเงินเต็มจำนวน ฿4,500\.00/);
    assert.match(sent[1]?.subject ?? "", /^ยกเลิกการจอง /);
  });

  test("cancelled: nothing for an unpaid hold", async () => {
    await sendBookingCancelledEmail(await booking("CANCELLED", "FAILED"));
    await sendBookingCancelledEmail(await booking("CANCELLED", null));
    assert.equal(sent.length, 0);
  });

  test("a mail provider failure is logged, never thrown", async (t) => {
    const logged = t.mock.method(console, "error", () => {});
    setMailer({ send: async () => Promise.reject(new Error("Resend send failed: HTTP 500")) });
    const code = await booking("CONFIRMED", "SUCCEEDED");
    await sendBookingConfirmedEmail(code);
    assert.equal(logged.mock.callCount(), 1);
    assert.match(String(logged.mock.calls[0]?.arguments[0]), new RegExp(`${code} not sent: Resend send failed: HTTP 500`));
  });
});
