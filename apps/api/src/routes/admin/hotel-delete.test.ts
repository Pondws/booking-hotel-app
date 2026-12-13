import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import request from "supertest";
import { adminHotelListSchema, adminHotelSchema } from "@booking/shared";
import { app } from "../../app";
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
} from "../../test/catalog-fixtures";

const LABEL = "admin-hotel-delete";

describe("DELETE /api/admin/hotels/:hotelId", () => {
  let adminId = "";
  let adminCookie = "";
  let staffId = "";
  let staffCookie = "";

  const del = (hotelId: string, cookie = adminCookie) =>
    request(app).delete(`/api/admin/hotels/${hotelId}`).set("Cookie", cookie);
  const get = (hotelId: string) => request(app).get(`/api/admin/hotels/${hotelId}`).set("Cookie", adminCookie);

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
    const fx = await createCatalogFixture(LABEL, {
      roomTypes: [{ capacity: 2, basePrice: 1000, rooms: 1 }],
    });
    assert.equal(adminHotelSchema.parse((await get(fx.hotelId)).body.data).deletable, true);
    const res = await del(fx.hotelId);
    assert.equal(res.status, 409);
    assert.equal(res.body.error.message, "Deactivate the hotel before deleting it.");
    assert.equal(await prisma.hotel.count({ where: { id: fx.hotelId } }), 1);
    assert.equal(await prisma.room.count({ where: { roomType: { hotelId: fx.hotelId } } }), 1);
  });

  test("an inactive hotel with a booking (any status) → 409, deletable = false, nothing removed", async () => {
    const fx = await createCatalogFixture(LABEL, {
      isActive: false,
      roomTypes: [{ capacity: 2, basePrice: 1000, rooms: 1 }],
    });
    await addBooking(fx, fx.roomTypes[0]!.roomIds[0]!, "2030-01-10", "2030-01-12", "CANCELLED");

    const detail = adminHotelSchema.parse((await get(fx.hotelId)).body.data);
    assert.equal(detail.deletable, false);
    const list = adminHotelListSchema.parse(
      (await request(app).get(`/api/admin/hotels?q=${encodeURIComponent(fx.name)}`).set("Cookie", adminCookie)).body
        .data,
    );
    assert.equal(list.items.find((h) => h.id === fx.hotelId)?.deletable, false);

    const res = await del(fx.hotelId);
    assert.equal(res.status, 409);
    assert.match(res.body.error.message, /has bookings/);
    assert.equal(await prisma.hotel.count({ where: { id: fx.hotelId } }), 1);
    assert.equal(await prisma.room.count({ where: { roomType: { hotelId: fx.hotelId } } }), 1);
  });

  test("inactive, no bookings → 204: hotel, room types, rooms, rates and promotions go; audit DELETE kept", async () => {
    const fx = await createCatalogFixture(LABEL, {
      isActive: false,
      roomTypes: [{ capacity: 2, basePrice: 1000, rooms: 2 }],
    });
    const roomTypeId = fx.roomTypes[0]!.id;
    await addRatePeriod(roomTypeId, "2030-02-01", "2030-02-05", 1500);
    await addPromotion(fx.hotelId, { name: "Early", type: "EARLY_BIRD", percentOff: 10, minDaysAhead: 30 });

    assert.equal(adminHotelSchema.parse((await get(fx.hotelId)).body.data).deletable, true);
    assert.equal((await del(fx.hotelId)).status, 204);

    assert.equal(await prisma.hotel.count({ where: { id: fx.hotelId } }), 0);
    assert.equal(await prisma.roomType.count({ where: { id: roomTypeId } }), 0);
    assert.equal(await prisma.room.count({ where: { roomTypeId } }), 0);
    assert.equal(await prisma.ratePeriod.count({ where: { roomTypeId } }), 0);
    assert.equal(await prisma.promotion.count({ where: { hotelId: fx.hotelId } }), 0);
    assert.equal((await get(fx.hotelId)).status, 404);

    const audit = await prisma.auditLog.findFirst({
      where: { entityType: "HOTEL", entityId: fx.hotelId, action: "DELETE" },
    });
    assert.ok(audit);
    assert.equal(audit.actorId, adminId);
    assert.equal(audit.hotelId, null);
  });
});
