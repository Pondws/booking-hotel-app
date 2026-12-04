import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import type { PublicUser } from "@booking/shared";
import { Prisma } from "../generated/prisma/client";
import { setMailer, type MailMessage } from "../lib/mailer";
import { MockProvider } from "../lib/payments/mock-provider";
import { prisma } from "../lib/prisma";
import {
  addBooking,
  cleanupCatalogFixtures,
  clearBookings,
  createCatalogFixture,
  type CatalogFixture,
} from "../test/catalog-fixtures";
import { REFUND_RETRY_AFTER_MS, retryStrandedRefunds, settlePayment, startPayment } from "./payment.service";

const LABEL = "pay-svc";
const MIN = 60_000;

describe("settlePayment", () => {
  let fx: CatalogFixture;
  let roomId = "";
  let mock: MockProvider;
  const sent: MailMessage[] = [];

  /** A PENDING hold (expiring at `expiresAt`) with a PENDING ฿3,000 payment on a fresh mock intent. */
  const holdWithPayment = async (expiresAt: Date) => {
    const booking = await addBooking(fx, roomId, "2030-03-01", "2030-03-03", "PENDING", expiresAt);
    const payment = await prisma.payment.create({
      data: { bookingId: booking.id, amount: new Prisma.Decimal("3000.00"), currency: "THB", provider: "mock" },
    });
    const { providerRef } = await mock.createIntent({
      amountMinor: 300000,
      currency: "THB",
      idempotencyKey: payment.id,
      metadata: {},
    });
    await prisma.payment.update({ where: { id: payment.id }, data: { providerRef } });
    return { bookingId: booking.id, paymentId: payment.id, ref: providerRef };
  };
  const bookingOf = (id: string) => prisma.booking.findUniqueOrThrow({ where: { id } });
  const paymentOf = (id: string) => prisma.payment.findUniqueOrThrow({ where: { id } });

  before(async () => {
    await cleanupCatalogFixtures(LABEL);
    fx = await createCatalogFixture(LABEL, { roomTypes: [{ capacity: 2, basePrice: 1500, rooms: 1 }] });
    roomId = fx.roomTypes[0]!.roomIds[0]!;
    setMailer({ send: async (m) => void sent.push(m) });
  });
  beforeEach(async () => {
    await clearBookings(fx);
    mock = new MockProvider();
    sent.length = 0;
  });
  after(async () => {
    await cleanupCatalogFixtures(LABEL);
    await prisma.$disconnect();
  });

  test("confirms the booking on success", async () => {
    const now = new Date();
    const { bookingId, paymentId, ref } = await holdWithPayment(new Date(now.getTime() + 10 * MIN));
    mock.succeed(ref);
    assert.equal(await settlePayment(ref, "SUCCEEDED", now, { provider: mock }), "confirmed");
    const booking = await bookingOf(bookingId);
    assert.equal(booking.status, "CONFIRMED");
    assert.equal(booking.expiresAt, null);
    const payment = await paymentOf(paymentId);
    assert.equal(payment.status, "SUCCEEDED");
    assert.deepEqual(payment.paidAt, now);
  });

  test("is a no-op when repeated", async () => {
    const now = new Date();
    const { paymentId, ref } = await holdWithPayment(new Date(now.getTime() + 10 * MIN));
    mock.succeed(ref);
    await settlePayment(ref, "SUCCEEDED", now, { provider: mock });
    const later = new Date(now.getTime() + MIN);
    assert.equal(await settlePayment(ref, "SUCCEEDED", later, { provider: mock }), "noop");
    assert.deepEqual((await paymentOf(paymentId)).paidAt, now);
  });

  test("settles once when two settlers race", async () => {
    const now = new Date();
    const { bookingId, ref } = await holdWithPayment(new Date(now.getTime() + 10 * MIN));
    mock.succeed(ref);
    const results = await Promise.all([
      settlePayment(ref, "SUCCEEDED", now, { provider: mock }),
      settlePayment(ref, "SUCCEEDED", now, { provider: mock }),
    ]);
    assert.deepEqual(results.sort(), ["confirmed", "noop"]);
    const booking = await bookingOf(bookingId);
    assert.equal(booking.status, "CONFIRMED");
    assert.deepEqual(mock.refunds, []);
    // One confirmation email, from the settler that confirmed
    assert.equal(sent.length, 1);
    assert.equal(sent[0]?.to, "guest@test.local");
    assert.match(sent[0]?.subject ?? "", new RegExp(`^ยืนยันการจอง ${booking.code}`));
  });

  test("marks FAILED", async () => {
    const now = new Date();
    const { bookingId, paymentId, ref } = await holdWithPayment(new Date(now.getTime() + 10 * MIN));
    mock.cancel(ref);
    assert.equal(await settlePayment(ref, "FAILED", now, { provider: mock }), "failed");
    assert.equal((await paymentOf(paymentId)).status, "FAILED");
    assert.equal((await bookingOf(bookingId)).status, "PENDING");
  });

  test("refunds a success after the hold lapsed", async () => {
    const now = new Date();
    const { bookingId, paymentId, ref } = await holdWithPayment(new Date(now.getTime() - MIN));
    mock.succeed(ref);
    assert.equal(await settlePayment(ref, "SUCCEEDED", now, { provider: mock }), "refunded");
    assert.notEqual((await bookingOf(bookingId)).status, "CONFIRMED");
    const payment = await paymentOf(paymentId);
    assert.equal(payment.status, "REFUNDED");
    assert.deepEqual(payment.refundedAt, now);
    assert.deepEqual(mock.refunds, [ref]);
    assert.equal(sent.length, 0, "no confirmation for a booking that wasn't confirmed");
  });

  test("refund retry is idempotent", async () => {
    const now = new Date();
    const { paymentId, ref } = await holdWithPayment(new Date(now.getTime() - MIN));
    mock.succeed(ref);
    mock.failNextRefund = true;
    await assert.rejects(settlePayment(ref, "SUCCEEDED", now, { provider: mock }));
    assert.equal((await paymentOf(paymentId)).status, "SUCCEEDED");
    assert.equal(await settlePayment(ref, "SUCCEEDED", now, { provider: mock }), "refunded");
    assert.equal(await settlePayment(ref, "SUCCEEDED", now, { provider: mock }), "noop");
    assert.equal(mock.refunds.length, 1);
    assert.equal((await paymentOf(paymentId)).status, "REFUNDED");
  });

  test("refunds an amount mismatch instead of confirming", async () => {
    const now = new Date();
    const { bookingId, paymentId, ref } = await holdWithPayment(new Date(now.getTime() + 10 * MIN));
    mock.succeed(ref);
    mock.setAmount(ref, 1);
    assert.equal(await settlePayment(ref, "SUCCEEDED", now, { provider: mock }), "refunded");
    assert.equal((await paymentOf(paymentId)).status, "REFUNDED");
    assert.equal((await bookingOf(bookingId)).status, "PENDING");
    assert.deepEqual(mock.refunds, [ref]);
  });

  test("refunds a success that lands on a payment already marked FAILED", async () => {
    const now = new Date();
    const { bookingId, paymentId, ref } = await holdWithPayment(new Date(now.getTime() + 10 * MIN));
    await prisma.payment.update({ where: { id: paymentId }, data: { status: "FAILED" } });
    mock.succeed(ref);
    assert.equal(await settlePayment(ref, "SUCCEEDED", now, { provider: mock }), "refunded");
    const payment = await paymentOf(paymentId);
    assert.equal(payment.status, "REFUNDED");
    assert.ok(payment.refundedAt);
    assert.notEqual((await bookingOf(bookingId)).status, "CONFIRMED");
    assert.deepEqual(mock.refunds, [ref]);
    assert.equal(await settlePayment(ref, "SUCCEEDED", now, { provider: mock }), "noop");
    assert.equal(mock.refunds.length, 1);
  });

  test("a repeated success after the stay COMPLETED does not refund", async () => {
    const now = new Date();
    const { bookingId, paymentId, ref } = await holdWithPayment(new Date(now.getTime() + 10 * MIN));
    mock.succeed(ref);
    await settlePayment(ref, "SUCCEEDED", now, { provider: mock });
    await prisma.booking.update({ where: { id: bookingId }, data: { status: "COMPLETED" } });
    assert.equal(await settlePayment(ref, "SUCCEEDED", now, { provider: mock }), "noop");
    assert.deepEqual(mock.refunds, []);
    assert.equal((await paymentOf(paymentId)).status, "SUCCEEDED");
  });

  const ownerOf = (): Promise<PublicUser> =>
    prisma.user.findUniqueOrThrow({
      where: { id: fx.userId },
      select: { id: true, email: true, name: true, phone: true, role: true },
    });

  test("startPayment: a failed createIntent leaves the payment PENDING so a retry reuses it", async () => {
    const now = new Date();
    const booking = await addBooking(fx, roomId, "2030-03-01", "2030-03-03", "PENDING", new Date(now.getTime() + 10 * MIN));
    const flaky = new (class extends MockProvider {
      failNext = true;
      override async createIntent(i: Parameters<MockProvider["createIntent"]>[0]) {
        if (this.failNext) {
          this.failNext = false;
          throw new Error("stripe down");
        }
        return super.createIntent(i);
      }
    })();
    const user = await ownerOf();
    await assert.rejects(startPayment(user, booking.code, now, { provider: flaky }));
    const [row] = await prisma.payment.findMany({ where: { bookingId: booking.id } });
    assert.equal(row!.status, "PENDING");
    const { clientSecret } = await startPayment(user, booking.code, now, { provider: flaky });
    const rows = await prisma.payment.findMany({ where: { bookingId: booking.id } });
    assert.equal(rows.length, 1);
    assert.equal(clientSecret, `${rows[0]!.providerRef}_secret`);
  });

  test("startPayment: a payment given up while its intent was being created is not handed out", async () => {
    const now = new Date();
    const booking = await addBooking(fx, roomId, "2030-03-01", "2030-03-03", "PENDING", new Date(now.getTime() + 10 * MIN));
    // A concurrent cancel marks the row FAILED while createIntent is in flight.
    const racing = new (class extends MockProvider {
      override async createIntent(i: Parameters<MockProvider["createIntent"]>[0]) {
        await prisma.payment.updateMany({ where: { bookingId: booking.id }, data: { status: "FAILED" } });
        return super.createIntent(i);
      }
    })();
    await assert.rejects(startPayment(await ownerOf(), booking.code, now, { provider: racing }), (err: unknown) =>
      err instanceof Error && "status" in err && err.status === 409,
    );
    const [row] = await prisma.payment.findMany({ where: { bookingId: booking.id } });
    assert.equal(row!.status, "FAILED");
    assert.ok(row!.providerRef, "the intent is recorded so a late success can still be refunded");
    assert.deepEqual(racing.cancelled, [row!.providerRef]);
  });

  test("unknown ref is a no-op", async () => {
    assert.equal(await settlePayment("mock_pi_nope", "SUCCEEDED", new Date(), { provider: mock }), "noop");
  });

  /** A paid booking left in `status`, last touched `ageMs` ago (what a failed refund on cancel leaves). */
  const paidBooking = async (status: "CANCELLED" | "EXPIRED" | "CONFIRMED", ageMs: number) => {
    const now = new Date();
    const hold = await holdWithPayment(new Date(now.getTime() + 10 * MIN));
    mock.succeed(hold.ref);
    await prisma.payment.update({ where: { id: hold.paymentId }, data: { status: "SUCCEEDED", paidAt: now } });
    await prisma.booking.update({ where: { id: hold.bookingId }, data: { status, expiresAt: null } });
    // @updatedAt can't be back-dated through Prisma
    await prisma.$executeRaw`UPDATE bookings SET updated_at = ${new Date(now.getTime() - ageMs)} WHERE id = ${hold.bookingId}`;
    return hold;
  };
  // Other suites' stale rows may sit in the dev DB too; a high limit keeps ours in the batch.
  const reconcile = () => retryStrandedRefunds(new Date(), { provider: mock, limit: 1000 });

  test("retryStrandedRefunds refunds a charge left on a cancelled or expired booking, once", async () => {
    for (const status of ["CANCELLED", "EXPIRED"] as const) {
      mock = new MockProvider();
      const { paymentId, ref } = await paidBooking(status, REFUND_RETRY_AFTER_MS + MIN);
      mock.failNextRefund = true;
      await reconcile(); // still failing: logged, row unchanged
      assert.equal((await paymentOf(paymentId)).status, "SUCCEEDED");

      await reconcile();
      const payment = await paymentOf(paymentId);
      assert.equal(payment.status, "REFUNDED");
      assert.ok(payment.refundedAt);
      await reconcile();
      assert.deepEqual(mock.refunds, [ref], `${status}: refunded exactly once`);
    }
  });

  test("retryStrandedRefunds leaves paid stays and fresh cancels alone", async () => {
    // One room, same dates: the cancelled one first so the confirmed stay doesn't overlap an active hold
    const fresh = await paidBooking("CANCELLED", MIN); // its own refund attempt may still be running
    const stay = await paidBooking("CONFIRMED", REFUND_RETRY_AFTER_MS + MIN);
    await reconcile();
    assert.equal((await paymentOf(stay.paymentId)).status, "SUCCEEDED");
    assert.equal((await paymentOf(fresh.paymentId)).status, "SUCCEEDED");
    assert.deepEqual(mock.refunds, []);
  });
});
