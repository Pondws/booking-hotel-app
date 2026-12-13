import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import request from "supertest";
import { adminHotelListSchema, adminHotelSchema } from "@booking/shared";
import { app } from "../../app";
import { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import {
  addBooking,
  addPromotion,
  addRatePeriod,
  assignStaff,
  cleanupCatalogFixtures,
  createCatalogFixture,
  createFixtureUser,
  signIn,
  type CatalogFixture,
} from "../../test/catalog-fixtures";

const LABEL = "admin-hotel-delete";

describe("DELETE /api/admin/hotels/:hotelId (remove or archive)", () => {
  let adminId = "";
  let adminCookie = "";
  let staffId = "";
  let staffCookie = "";

  const del = (hotelId: string, cookie = adminCookie) =>
    request(app).delete(`/api/admin/hotels/${hotelId}`).set("Cookie", cookie);
  const get = (path: string) => request(app).get(path).set("Cookie", adminCookie);
  const detail = async (hotelId: string) =>
    adminHotelSchema.parse((await get(`/api/admin/hotels/${hotelId}`)).body.data);

  /** An inactive hotel with one room type of one room. */
  const inactiveHotel = () =>
    createCatalogFixture(LABEL, { isActive: false, roomTypes: [{ capacity: 2, basePrice: 1000, rooms: 1 }] });
  const roomOf = (fx: CatalogFixture) => fx.roomTypes[0]!.roomIds[0]!;

  before(async () => {
    await cleanupCatalogFixtures(LABEL);
    const admin = await createFixtureUser(LABEL, "ADMIN");
    adminId = admin.id;
    adminCookie = `admin_sid=${await signIn(admin.id, "ADMIN")}`;
    const staff = await createFixtureUser(LABEL, "STAFF");
    staffId = staff.id;
    staffCookie = `admin_sid=${await signIn(staff.id, "ADMIN")}`;
  });

  after(async () => {
    await cleanupCatalogFixtures(LABEL);
    await prisma.$disconnect();
  });

  test("staff (even assigned) → 403; unknown hotel → 404", async () => {
    const fx = await createCatalogFixture(LABEL, { roomTypes: [] });
    await assignStaff(staffId, fx.hotelId);
    assert.equal((await del(fx.hotelId, staffCookie)).status, 403);
    assert.equal((await del("does-not-exist")).status, 404);
  });

  test("an active hotel → 409 (deactivate first), even with no bookings; nothing removed", async () => {
    const fx = await createCatalogFixture(LABEL, { roomTypes: [{ capacity: 2, basePrice: 1000, rooms: 1 }] });
    const state = await detail(fx.hotelId);
    assert.deepEqual([state.deletable, state.hasBookings, state.deleteBlockers], [true, false, []]);
    const res = await del(fx.hotelId);
    assert.equal(res.status, 409);
    assert.equal(res.body.error.message, "Deactivate the hotel before deleting it.");
    assert.equal(await prisma.hotel.count({ where: { id: fx.hotelId } }), 1);
  });

  test("blockers → 409 and listed: unfinished booking, refund not through, open support request", async () => {
    const fx = await inactiveHotel();
    const live = await addBooking(fx, roomOf(fx), "2030-01-10", "2030-01-12", "CONFIRMED");
    const cancelled = await addBooking(fx, roomOf(fx), "2030-02-10", "2030-02-12", "CANCELLED");
    await prisma.payment.create({
      data: { bookingId: cancelled.id, amount: new Prisma.Decimal(1000), currency: "THB", status: "SUCCEEDED", provider: "mock" },
    });
    await prisma.supportRequest.create({
      data: { bookingId: live.id, userId: fx.userId, hotelId: fx.hotelId, topic: "OTHER", message: "Hi" },
    });

    const state = await detail(fx.hotelId);
    assert.equal(state.hasBookings, true);
    assert.equal(state.deletable, false);
    assert.deepEqual(state.deleteBlockers, ["ACTIVE_BOOKINGS", "PENDING_REFUND", "OPEN_SUPPORT"]);
    const list = adminHotelListSchema.parse(
      (await get(`/api/admin/hotels?q=${encodeURIComponent(fx.name)}`)).body.data,
    );
    assert.deepEqual(list.items.find((h) => h.id === fx.hotelId)?.deleteBlockers, state.deleteBlockers);

    const res = await del(fx.hotelId);
    assert.equal(res.status, 409);
    assert.match(res.body.error.message, /haven't finished/);
    assert.equal((await prisma.hotel.findUniqueOrThrow({ where: { id: fx.hotelId } })).archivedAt, null);
  });

  test("a lapsed PENDING hold doesn't block", async () => {
    const fx = await inactiveHotel();
    await addBooking(fx, roomOf(fx), "2030-03-10", "2030-03-12", "PENDING", new Date(Date.now() - 60_000));
    assert.deepEqual((await detail(fx.hotelId)).deleteBlockers, []);
  });

  test("finished bookings only → 204 archived: gone from admin, guests keep their booking", async () => {
    const fx = await inactiveHotel();
    const booking = await addBooking(fx, roomOf(fx), "2029-01-10", "2029-01-12", "COMPLETED");
    await assignStaff(staffId, fx.hotelId);
    const wishlist = await prisma.wishlist.create({ data: { userId: fx.userId, name: `${LABEL} list` } });
    await prisma.wishlistItem.create({ data: { wishlistId: wishlist.id, hotelId: fx.hotelId } });

    assert.equal((await del(fx.hotelId)).status, 204);

    const row = await prisma.hotel.findUniqueOrThrow({ where: { id: fx.hotelId } });
    assert.ok(row.archivedAt);
    assert.equal(row.isActive, false);
    // The booking and its room / room type stay, so the guest's history still resolves
    const kept = await prisma.booking.findUniqueOrThrow({
      where: { id: booking.id },
      select: { room: { select: { roomType: { select: { hotel: { select: { name: true } } } } } } },
    });
    assert.equal(kept.room.roomType.hotel.name, fx.name);
    const guestCookie = `sid=${await signIn(fx.userId, "WEB")}`;
    const mine = await request(app).get(`/api/bookings/${booking.code}`).set("Cookie", guestCookie);
    assert.equal(mine.status, 200);
    assert.equal(await prisma.hotelStaff.count({ where: { hotelId: fx.hotelId } }), 0);
    assert.equal(await prisma.wishlistItem.count({ where: { hotelId: fx.hotelId } }), 0);

    // Gone for every admin read / write
    const base = `/api/admin/hotels/${fx.hotelId}`;
    assert.equal((await get(base)).status, 404);
    assert.equal((await get(`${base}/room-types`)).status, 404);
    assert.equal((await get(`${base}/promotions`)).status, 404);
    const reactivate = await request(app).patch(`${base}/status`).set("Cookie", adminCookie).send({ isActive: true });
    assert.equal(reactivate.status, 404);
    assert.equal((await del(fx.hotelId)).status, 404);
    const assign = await request(app)
      .post(`/api/admin/staff/${staffId}/hotels`)
      .set("Cookie", adminCookie)
      .send({ hotelId: fx.hotelId });
    assert.equal(assign.status, 404);
    const list = adminHotelListSchema.parse(
      (await get(`/api/admin/hotels?q=${encodeURIComponent(fx.name)}`)).body.data,
    );
    assert.equal(list.items.some((h) => h.id === fx.hotelId), false);

    const audit = await prisma.auditLog.findFirst({
      where: { entityType: "HOTEL", entityId: fx.hotelId, action: "DELETE" },
    });
    assert.ok(audit);
    assert.equal(audit.actorId, adminId);
    assert.equal(audit.hotelId, fx.hotelId);
  });

  test("never booked → 204 removed: hotel, room types, rooms, rates and promotions go", async () => {
    const fx = await inactiveHotel();
    const roomTypeId = fx.roomTypes[0]!.id;
    await addRatePeriod(roomTypeId, "2030-02-01", "2030-02-05", 1500);
    await addPromotion(fx.hotelId, { name: "Early", type: "EARLY_BIRD", percentOff: 10, minDaysAhead: 30 });

    assert.equal((await detail(fx.hotelId)).hasBookings, false);
    assert.equal((await del(fx.hotelId)).status, 204);

    assert.equal(await prisma.hotel.count({ where: { id: fx.hotelId } }), 0);
    assert.equal(await prisma.roomType.count({ where: { id: roomTypeId } }), 0);
    assert.equal(await prisma.room.count({ where: { roomTypeId } }), 0);
    assert.equal(await prisma.ratePeriod.count({ where: { roomTypeId } }), 0);
    assert.equal(await prisma.promotion.count({ where: { hotelId: fx.hotelId } }), 0);

    const audit = await prisma.auditLog.findFirst({
      where: { entityType: "HOTEL", entityId: fx.hotelId, action: "DELETE" },
    });
    assert.ok(audit);
    assert.equal(audit.hotelId, null);
  });
});
