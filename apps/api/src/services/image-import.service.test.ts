import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import type { ImageStorage, StoredObject } from "../lib/storage";
import { prisma } from "../lib/prisma";
import { cleanupCatalogFixtures, createCatalogFixture } from "../test/catalog-fixtures";
import { importExternalImages } from "./image-import.service";

const LABEL = "image-import";
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const STORED = "https://store.test/public/images/";

/** In-memory "supabase" storage: absolute URLs under STORED. */
class FakeStorage implements ImageStorage {
  readonly name = "supabase";
  readonly saved: string[] = [];
  async save(key: string): Promise<string> {
    this.saved.push(key);
    return `${STORED}${key}`;
  }
  async list(): Promise<StoredObject[]> {
    return [];
  }
  async remove(): Promise<void> {}
  keyOf(url: string): string | null {
    return url.startsWith(STORED) ? url.slice(STORED.length) : null;
  }
}

// Offline: only these "remote" URLs exist
const remote: Record<string, () => Response> = {
  "https://img.test/shared.png": () => new Response(PNG, { headers: { "content-type": "image/png" } }),
  "https://img.test/fake.png": () => new Response("<html>", { headers: { "content-type": "image/png" } }),
};
const fetchImpl = async (url: string) => (remote[url] ?? (() => new Response("nope", { status: 404 })))();

describe("importExternalImages", () => {
  before(() => cleanupCatalogFixtures(LABEL));
  after(() => cleanupCatalogFixtures(LABEL));

  test("copies outside images into storage once and repoints every row", async (t) => {
    t.mock.method(console, "error", () => {});
    const fx = await createCatalogFixture(LABEL, { roomTypes: [{ capacity: 2, basePrice: 1000, rooms: 1 }] });
    const roomType = fx.roomTypes[0];
    assert.ok(roomType);
    const inStorage = `${STORED}hotels/already.png`;
    await prisma.hotelImage.createMany({
      data: [
        { hotelId: fx.hotelId, url: "https://img.test/shared.png", sortOrder: 0 },
        { hotelId: fx.hotelId, url: inStorage, sortOrder: 1 },
        { hotelId: fx.hotelId, url: "https://img.test/missing.png", sortOrder: 2 },
        { hotelId: fx.hotelId, url: "https://img.test/fake.png", sortOrder: 3 },
      ],
    });
    await prisma.roomTypeImage.create({ data: { roomTypeId: roomType.id, url: "https://img.test/shared.png" } });

    const storage = new FakeStorage();
    const result = await importExternalImages({ storage, fetchImpl, hotelIds: [fx.hotelId] });

    // shared.png is copied into hotels/ for the hotel row, and reused for the room type row
    assert.deepEqual(result, { updated: 2, failed: 2 });
    assert.equal(storage.saved.length, 1);
    assert.match(storage.saved[0] ?? "", /^hotels\/[0-9a-f-]{36}\.png$/);

    const hotelUrls = (
      await prisma.hotelImage.findMany({ where: { hotelId: fx.hotelId }, orderBy: { sortOrder: "asc" } })
    ).map((i) => i.url);
    assert.deepEqual(hotelUrls, [
      `${STORED}${storage.saved[0]}`,
      inStorage,
      "https://img.test/missing.png", // 404: left as it was
      "https://img.test/fake.png", // not really a PNG: left as it was
    ]);
    const roomImage = await prisma.roomTypeImage.findFirst({ where: { roomTypeId: roomType.id } });
    assert.equal(roomImage?.url, `${STORED}${storage.saved[0]}`);

    // Re-running only retries the failures
    const again = await importExternalImages({ storage, fetchImpl, hotelIds: [fx.hotelId] });
    assert.deepEqual(again, { updated: 0, failed: 2 });
    assert.equal(storage.saved.length, 1);
  });

  test("refuses local storage", async () => {
    const local = Object.assign(new FakeStorage(), { name: "local" as const });
    await assert.rejects(importExternalImages({ storage: local, fetchImpl, hotelIds: [] }), /STORAGE_PROVIDER=supabase/);
  });
});
