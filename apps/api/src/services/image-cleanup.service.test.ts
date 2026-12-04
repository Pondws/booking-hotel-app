import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm, utimes } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { LocalStorage } from "../lib/storage/local-storage";
import { prisma } from "../lib/prisma";
import { cleanupCatalogFixtures, createCatalogFixture } from "../test/catalog-fixtures";
import { deleteOrphanImages, ORPHAN_IMAGE_MIN_AGE_MS } from "./image-cleanup.service";

const LABEL = "image-cleanup";
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
const HOUR = 60 * 60 * 1000;

// A throwaway upload dir: the dev DB's own images live in other storage and are never touched
describe("deleteOrphanImages", () => {
  let dir = "";
  let storage: LocalStorage;

  before(async () => {
    await cleanupCatalogFixtures(LABEL);
    dir = await mkdtemp(path.join(tmpdir(), "image-cleanup-test-"));
    storage = new LocalStorage(dir);
  });

  after(async () => {
    await cleanupCatalogFixtures(LABEL);
    await rm(dir, { recursive: true, force: true });
  });

  test("deletes old files no hotel or room type uses, keeps the rest", async () => {
    const id = randomUUID();
    const keys = {
      orphan: `hotels/${id}-orphan.png`,
      hotel: `hotels/${id}-used.png`,
      roomType: `room-types/${id}-used.png`,
      fresh: `room-types/${id}-fresh.png`,
    };
    for (const key of Object.values(keys)) await storage.save(key, PNG);

    const now = new Date();
    const old = new Date(now.getTime() - ORPHAN_IMAGE_MIN_AGE_MS - HOUR);
    for (const key of [keys.orphan, keys.hotel, keys.roomType]) await utimes(path.join(dir, key), old, old);

    const fx = await createCatalogFixture(LABEL, { roomTypes: [{ capacity: 2, basePrice: 1000, rooms: 1 }] });
    // Saved under a different API origin than the one serving the cleanup: still counts as in use
    await prisma.hotelImage.create({
      data: { hotelId: fx.hotelId, url: `https://api.example.com/uploads/${keys.hotel}` },
    });
    const roomType = fx.roomTypes[0];
    assert.ok(roomType);
    await prisma.roomTypeImage.create({
      data: { roomTypeId: roomType.id, url: `http://localhost:8000/uploads/${keys.roomType}` },
    });

    assert.equal(await deleteOrphanImages(now, storage), 1);

    const left = (await storage.list()).map((o) => o.key).sort();
    assert.deepEqual(left, [keys.hotel, keys.fresh, keys.roomType].sort());
  });

  test("a file younger than the minimum age is kept even when unused", async () => {
    const key = `hotels/${randomUUID()}.png`;
    await storage.save(key, PNG);
    assert.equal(await deleteOrphanImages(new Date(), storage), 0);
    assert.ok((await storage.list()).some((o) => o.key === key));
  });
});
