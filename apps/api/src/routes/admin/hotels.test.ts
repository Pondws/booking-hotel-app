import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import request from "supertest";
import { adminHotelListSchema, adminHotelSchema, type PublicUser } from "@booking/shared";
import { app } from "../../app";
import { prisma } from "../../lib/prisma";
import {
  assignStaff,
  cleanupCatalogFixtures,
  createCatalogFixture,
  createFixtureUser,
  signIn,
  type CatalogFixture,
} from "../../test/catalog-fixtures";

const LABEL = "admin-hotels";

describe("admin hotels read API", () => {
  let h1: CatalogFixture;
  let h2: CatalogFixture;
  let h3: CatalogFixture;
  let staff: PublicUser;
  let admin: PublicUser;
  let staffCookie = "";
  let adminCookie = "";
  let webCookie = "";

  const get = (path: string, cookie?: string) => {
    const req = request(app).get(path);
    return cookie ? req.set("Cookie", cookie) : req;
  };

  before(async () => {
    await cleanupCatalogFixtures(LABEL);
    const city = `AdminHotelsCity ${Date.now()}`;
    h1 = await createCatalogFixture(LABEL, { city, roomTypes: [] });
    h2 = await createCatalogFixture(LABEL, { city, isActive: false, roomTypes: [] });
    h3 = await createCatalogFixture(LABEL, { roomTypes: [] });
    staff = await createFixtureUser(LABEL, "STAFF");
    admin = await createFixtureUser(LABEL, "ADMIN");
    await assignStaff(staff.id, h1.hotelId);
    await assignStaff(staff.id, h2.hotelId);
    staffCookie = `admin_sid=${await signIn(staff.id, "ADMIN")}`;
    adminCookie = `admin_sid=${await signIn(admin.id, "ADMIN")}`;
    webCookie = `sid=${await signIn(staff.id, "WEB")}`;
  });

  after(async () => {
    await cleanupCatalogFixtures(LABEL);
    await prisma.$disconnect();
  });

  describe("GET /api/admin/hotels", () => {
    test("list as staff only returns assigned hotels", async () => {
      const res = await get("/api/admin/hotels?pageSize=50", staffCookie);
      assert.equal(res.status, 200);
      const { items } = adminHotelListSchema.parse(res.body.data);
      const ids = items.map((i) => i.id);
      assert.ok(ids.includes(h1.hotelId) && ids.includes(h2.hotelId));
      assert.ok(!ids.includes(h3.hotelId));
      for (const id of ids) assert.ok([h1.hotelId, h2.hotelId].includes(id));
    });

    test("list as admin filters by q, status and paginates", async () => {
      const q = encodeURIComponent(h1.city);
      const all = await get(`/api/admin/hotels?q=${q}`, adminCookie);
      assert.equal(all.status, 200);
      const allIds = adminHotelListSchema.parse(all.body.data).items.map((i) => i.id).sort();
      assert.deepEqual(allIds, [h1.hotelId, h2.hotelId].sort());

      const active = await get(`/api/admin/hotels?q=${q}&status=active`, adminCookie);
      assert.deepEqual(
        adminHotelListSchema.parse(active.body.data).items.map((i) => i.id),
        [h1.hotelId],
      );
      const inactive = await get(`/api/admin/hotels?q=${q}&status=inactive`, adminCookie);
      assert.deepEqual(
        adminHotelListSchema.parse(inactive.body.data).items.map((i) => i.id),
        [h2.hotelId],
      );

      const paged = adminHotelListSchema.parse(
        (await get(`/api/admin/hotels?q=${q}&pageSize=1`, adminCookie)).body.data,
      );
      assert.equal(paged.items.length, 1);
      assert.equal(paged.total, 2);
    });

    test("sorts by a column (status ascending = active first) and rejects an unknown sort", async () => {
      const q = encodeURIComponent(h1.city);
      const ids = async (sort: string) =>
        adminHotelListSchema
          .parse((await get(`/api/admin/hotels?q=${q}&${sort}`, adminCookie)).body.data)
          .items.map((i) => i.id);
      assert.deepEqual(await ids("sort=status&dir=asc"), [h1.hotelId, h2.hotelId]);
      assert.deepEqual(await ids("sort=status&dir=desc"), [h2.hotelId, h1.hotelId]);

      const bad = await get(`/api/admin/hotels?sort=slug`, adminCookie);
      assert.equal(bad.status, 400);
    });
  });

  describe("GET /api/admin/hotels/:hotelId", () => {
    test("assigned staff gets the hotel", async () => {
      const res = await get(`/api/admin/hotels/${h1.hotelId}`, staffCookie);
      assert.equal(res.status, 200);
      const hotel = adminHotelSchema.parse(res.body.data);
      assert.equal(hotel.checkInTime, "14:00");
      assert.equal(hotel.isActive, true);
      const inactive = adminHotelSchema.parse(
        (await get(`/api/admin/hotels/${h2.hotelId}`, staffCookie)).body.data,
      );
      assert.equal(inactive.isActive, false);
    });

    test("unassigned or unknown hotel as staff → 403", async () => {
      const res = await get(`/api/admin/hotels/${h3.hotelId}`, staffCookie);
      assert.equal(res.status, 403);
      assert.equal(res.body.error.message, "No access to this hotel");
      assert.equal((await get("/api/admin/hotels/does-not-exist", staffCookie)).status, 403);
    });

    test("unknown hotel as admin → 404", async () => {
      const res = await get("/api/admin/hotels/does-not-exist", adminCookie);
      assert.equal(res.status, 404);
      assert.equal(res.body.error.code, "NOT_FOUND");
    });

    test("web session cookie → 401", async () => {
      const res = await get(`/api/admin/hotels/${h1.hotelId}`, webCookie);
      assert.equal(res.status, 401);
    });
  });

  describe("GET /api/admin/amenities", () => {
    test("filters by scope", async () => {
      const res = await get("/api/admin/amenities?scope=HOTEL", staffCookie);
      assert.equal(res.status, 200);
      const items = res.body.data as { code: string; scope: string }[];
      assert.ok(items.length > 0);
      assert.ok(items.every((a) => a.scope === "HOTEL"));
      assert.ok(items.some((a) => a.code === "wifi"));
      assert.ok(!items.some((a) => a.code === "aircon"));
    });

    test("without scope returns both", async () => {
      const res = await get("/api/admin/amenities", staffCookie);
      const codes = (res.body.data as { code: string }[]).map((a) => a.code);
      assert.ok(codes.includes("wifi") && codes.includes("aircon"));
    });
  });

  describe("writes", () => {
    let w: CatalogFixture;
    // Tests use local storage: an uploaded file's URL is <API origin>/uploads/<key>
    const A = "http://localhost:8000/uploads/hotels/a.jpg";
    const B = "http://localhost:8000/uploads/hotels/b.jpg";
    const send = (method: "patch" | "put", path: string, body: unknown, cookie = staffCookie) =>
      request(app)[method](path).set("Cookie", cookie).send(body as object);
    const amenityId = async (code: string) =>
      (await prisma.amenity.findUniqueOrThrow({ where: { code } })).id;
    const publicGet = (slug: string) => request(app).get(`/api/hotels/${slug}`);

    before(async () => {
      w = await createCatalogFixture(LABEL, { roomTypes: [] });
      await assignStaff(staff.id, w.hotelId);
    });

    test("PATCH updates fields, keeps slug, hotel stays public", async () => {
      const res = await send("patch", `/api/admin/hotels/${w.hotelId}`, {
        name: `Cat Test ${LABEL} Renamed`,
        checkInTime: "15:00",
      });
      assert.equal(res.status, 200);
      const hotel = adminHotelSchema.parse(res.body.data);
      assert.equal(hotel.name, `Cat Test ${LABEL} Renamed`);
      assert.equal(hotel.checkInTime, "15:00");
      assert.equal(hotel.slug, w.slug);
      assert.equal((await publicGet(w.slug)).status, 200);
    });

    test("PATCH empty description → null; empty body and bad time → 400", async () => {
      const url = `/api/admin/hotels/${w.hotelId}`;
      const cleared = await send("patch", url, { description: "" });
      assert.equal(cleared.status, 200);
      assert.equal(cleared.body.data.description, null);
      assert.equal((await send("patch", url, {})).status, 400);
      const bad = await send("patch", url, { checkOutTime: "25:00" });
      assert.equal(bad.status, 400);
      assert.ok(bad.body.error.details.fieldErrors.checkOutTime);
    });

    test("PATCH unassigned hotel as staff → 403", async () => {
      const res = await send("patch", `/api/admin/hotels/${h3.hotelId}`, { city: "Nope" });
      assert.equal(res.status, 403);
    });

    test("PUT images replaces, orders and clears", async () => {
      const url = `/api/admin/hotels/${w.hotelId}/images`;
      const both = await send("put", url, { images: [{ url: B }, { url: A, alt: "A" }] });
      assert.equal(both.status, 200);
      const images = adminHotelSchema.parse(both.body.data).images;
      assert.deepEqual(images.map((i) => i.url), [B, A]);
      assert.deepEqual(images.map((i) => i.sortOrder), [0, 1]);
      assert.equal(images[0]?.alt, null);
      assert.equal(images[1]?.alt, "A");

      const one = await send("put", url, { images: [{ url: A }] });
      assert.deepEqual(adminHotelSchema.parse(one.body.data).images.map((i) => i.url), [A]);
      const none = await send("put", url, { images: [] });
      assert.equal(none.status, 200);
      assert.deepEqual(none.body.data.images, []);
    });

    test("PUT images rejects duplicates and more than 20", async () => {
      const url = `/api/admin/hotels/${w.hotelId}/images`;
      assert.equal((await send("put", url, { images: [{ url: A }, { url: A }] })).status, 400);
      const many = Array.from({ length: 21 }, (_, i) => ({ url: `http://localhost:8000/uploads/hotels/${i}.jpg` }));
      assert.equal((await send("put", url, { images: many })).status, 400);
    });

    test("PUT images rejects a link to another site, keeps one the hotel already has", async () => {
      const url = `/api/admin/hotels/${w.hotelId}/images`;
      const linked = await send("put", url, { images: [{ url: "https://example.com/x.jpg" }] });
      assert.equal(linked.status, 400);
      assert.equal(linked.body.error.message, "Images must be uploaded, not linked");

      // Saved before the rule existed
      await send("put", url, { images: [] });
      await prisma.hotelImage.create({ data: { hotelId: w.hotelId, url: "https://legacy.test/old.jpg" } });
      const kept = await send("put", url, { images: [{ url: "https://legacy.test/old.jpg" }, { url: A }] });
      assert.equal(kept.status, 200);
      await send("put", url, { images: [] });
    });

    test("PUT images on an unassigned hotel as staff → 403, nothing changed", async () => {
      const before = await prisma.hotelImage.count({ where: { hotelId: h3.hotelId } });
      const res = await send("put", `/api/admin/hotels/${h3.hotelId}/images`, {
        images: [{ url: A }],
      });
      assert.equal(res.status, 403);
      assert.equal(await prisma.hotelImage.count({ where: { hotelId: h3.hotelId } }), before);
    });

    test("PUT amenities replaces; room amenities and unknown ids → 400, unchanged", async () => {
      const url = `/api/admin/hotels/${w.hotelId}/amenities`;
      const wifi = await amenityId("wifi");
      const pool = await amenityId("pool");
      const aircon = await amenityId("aircon");
      const res = await send("put", url, { amenityIds: [wifi, pool] });
      assert.equal(res.status, 200);
      const codes = adminHotelSchema.parse(res.body.data).amenities.map((a) => a.code);
      assert.deepEqual(new Set(codes), new Set(["wifi", "pool"]));

      const room = await send("put", url, { amenityIds: [wifi, aircon] });
      assert.equal(room.status, 400);
      assert.ok(room.body.error.details.fieldErrors.amenityIds);
      const unknown = await send("put", url, { amenityIds: ["does-not-exist"] });
      assert.equal(unknown.status, 400);

      const detail = await get(`/api/admin/hotels/${w.hotelId}`, staffCookie);
      const after = adminHotelSchema.parse(detail.body.data).amenities.map((a) => a.code);
      assert.deepEqual(new Set(after), new Set(["wifi", "pool"]));
    });

    test("PATCH status: staff → 403; admin toggles public visibility", async () => {
      const url = `/api/admin/hotels/${w.hotelId}/status`;
      assert.equal((await send("patch", url, { isActive: false })).status, 403);
      const off = await send("patch", url, { isActive: false }, adminCookie);
      assert.equal(off.status, 200);
      assert.equal(off.body.data.isActive, false);
      assert.equal((await publicGet(w.slug)).status, 404);
      const on = await send("patch", url, { isActive: true }, adminCookie);
      assert.equal(on.body.data.isActive, true);
      assert.equal((await publicGet(w.slug)).status, 200);
    });

    test("deactivated hotel drops out of public search and comes back on reactivate", async () => {
      const url = `/api/admin/hotels/${w.hotelId}/status`;
      const searchIds = async () =>
        ((await request(app).get("/api/hotels").query({ city: w.city })).body.data.items as { id: string }[]).map(
          (h) => h.id,
        );
      assert.ok((await searchIds()).includes(w.hotelId));
      await send("patch", url, { isActive: false }, adminCookie);
      assert.equal((await searchIds()).includes(w.hotelId), false);
      await send("patch", url, { isActive: true }, adminCookie);
      assert.ok((await searchIds()).includes(w.hotelId));
    });

    test("PUT amenities on an unassigned hotel as staff → 403, nothing changed", async () => {
      const before = await prisma.hotelAmenity.count({ where: { hotelId: h3.hotelId } });
      const res = await send("put", `/api/admin/hotels/${h3.hotelId}/amenities`, {
        amenityIds: [await amenityId("wifi")],
      });
      assert.equal(res.status, 403);
      assert.equal(await prisma.hotelAmenity.count({ where: { hotelId: h3.hotelId } }), before);
    });

    test("every write on an unknown hotel as admin → 404", async () => {
      const base = "/api/admin/hotels/does-not-exist";
      const writes = [
        ["PATCH details", send("patch", base, { city: "Nope" }, adminCookie)],
        ["PUT images", send("put", `${base}/images`, { images: [] }, adminCookie)],
        ["PUT amenities", send("put", `${base}/amenities`, { amenityIds: [] }, adminCookie)],
        ["PATCH status", send("patch", `${base}/status`, { isActive: false }, adminCookie)],
      ] as const;
      for (const [name, pending] of writes) {
        const res = await pending;
        assert.equal(res.status, 404, name);
        assert.equal(res.body.error.code, "NOT_FOUND", name);
      }
    });

    describe("PUT /api/admin/hotels/:hotelId (whole hotel)", () => {
      const content = (over: Record<string, unknown> = {}) => ({
        name: `Cat Test ${LABEL} Whole`,
        city: w.city,
        address: "9 Whole Road",
        description: "Whole save",
        checkInTime: "13:00",
        checkOutTime: "11:00",
        images: [{ url: B, alt: "B" }, { url: A }],
        amenityIds: [] as string[],
        ...over,
      });

      test("saves details, times, ordered images and amenities in one request", async () => {
        const wifi = await amenityId("wifi");
        const res = await send("put", `/api/admin/hotels/${w.hotelId}`, content({ amenityIds: [wifi] }));
        assert.equal(res.status, 200);
        const hotel = adminHotelSchema.parse(res.body.data);
        assert.equal(hotel.name, `Cat Test ${LABEL} Whole`);
        assert.equal(hotel.address, "9 Whole Road");
        assert.equal(hotel.checkInTime, "13:00");
        assert.equal(hotel.checkOutTime, "11:00");
        assert.equal(hotel.slug, w.slug);
        assert.deepEqual(hotel.images.map((i) => [i.url, i.alt, i.sortOrder]), [
          [B, "B", 0],
          [A, null, 1],
        ]);
        assert.deepEqual(hotel.amenities.map((a) => a.code), ["wifi"]);

        const cleared = await send("put", `/api/admin/hotels/${w.hotelId}`, content({ description: "" }));
        assert.equal(cleared.body.data.description, null);
      });

      test("a ROOM amenity → 400 and nothing is saved (not even the details)", async () => {
        const url = `/api/admin/hotels/${w.hotelId}`;
        const ok = await send("put", url, content({ name: `Cat Test ${LABEL} Before` }));
        assert.equal(ok.status, 200);

        const bad = await send(
          "put",
          url,
          content({ name: `Cat Test ${LABEL} After`, images: [], amenityIds: [await amenityId("aircon")] }),
        );
        assert.equal(bad.status, 400);
        assert.ok(bad.body.error.details.fieldErrors.amenityIds);

        const after = adminHotelSchema.parse((await get(url, staffCookie)).body.data);
        assert.equal(after.name, `Cat Test ${LABEL} Before`);
        assert.equal(after.images.length, 2);
        assert.deepEqual(after.amenities, []);
      });

      test("missing fields, duplicate images and bad times → 400", async () => {
        const url = `/api/admin/hotels/${w.hotelId}`;
        assert.equal((await send("put", url, { name: "Only name" })).status, 400);
        const dup = await send("put", url, content({ images: [{ url: A }, { url: A }] }));
        assert.equal(dup.status, 400);
        assert.ok(dup.body.error.details.fieldErrors.images);
        const time = await send("put", url, content({ checkInTime: "24:00" }));
        assert.ok(time.body.error.details.fieldErrors.checkInTime);
      });

      test("unassigned staff → 403 and unchanged; unknown hotel as admin → 404", async () => {
        const before = await prisma.hotel.findUniqueOrThrow({ where: { id: h3.hotelId } });
        const res = await send("put", `/api/admin/hotels/${h3.hotelId}`, content());
        assert.equal(res.status, 403);
        const after = await prisma.hotel.findUniqueOrThrow({ where: { id: h3.hotelId } });
        assert.equal(after.name, before.name);
        const missing = await send("put", "/api/admin/hotels/does-not-exist", content(), adminCookie);
        assert.equal(missing.status, 404);
      });
    });

    describe("POST /api/admin/hotels (create with images and amenities)", () => {
      const post = (body: unknown) =>
        request(app).post("/api/admin/hotels").set("Cookie", adminCookie).send(body as object);

      test("creates the hotel with ordered images and hotel amenities", async () => {
        const res = await post({
          name: `Cat Test ${LABEL} Created`,
          city: w.city,
          address: "1 New Road",
          images: [{ url: B, alt: "B" }, { url: A }],
          amenityIds: [await amenityId("wifi")],
        });
        assert.equal(res.status, 201);
        const hotel = adminHotelSchema.parse(res.body.data);
        assert.equal(hotel.checkInTime, "14:00");
        assert.deepEqual(hotel.images.map((i) => [i.url, i.sortOrder]), [
          [B, 0],
          [A, 1],
        ]);
        assert.deepEqual(hotel.amenities.map((a) => a.code), ["wifi"]);
      });

      test("a ROOM amenity → 400 and no hotel is created", async () => {
        const name = `Cat Test ${LABEL} Rejected`;
        const res = await post({
          name,
          city: w.city,
          address: "1 New Road",
          images: [{ url: A }],
          amenityIds: [await amenityId("aircon")],
        });
        assert.equal(res.status, 400);
        assert.ok(res.body.error.details.fieldErrors.amenityIds);
        assert.equal(await prisma.hotel.count({ where: { name } }), 0);
      });

      test("a linked (not uploaded) image → 400 and no hotel is created", async () => {
        const name = `Cat Test ${LABEL} Linked`;
        const res = await post({ name, city: w.city, address: "1 New Road", images: [{ url: "https://example.com/a.jpg" }] });
        assert.equal(res.status, 400);
        assert.equal(res.body.error.message, "Images must be uploaded, not linked");
        assert.equal(await prisma.hotel.count({ where: { name } }), 0);
      });
    });

    test("web session cookie → 401 on the list and on writes", async () => {
      assert.equal((await get("/api/admin/hotels", webCookie)).status, 401);
      const res = await send("patch", `/api/admin/hotels/${w.hotelId}`, { city: "Nope" }, webCookie);
      assert.equal(res.status, 401);
    });
  });
});
