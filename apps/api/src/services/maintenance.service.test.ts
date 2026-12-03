import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { generateToken, hashToken } from "../lib/session-token";
import { prisma } from "../lib/prisma";
import {
  addBooking,
  cleanupCatalogFixtures,
  createCatalogFixture,
  type CatalogFixture,
} from "../test/catalog-fixtures";
import { runMaintenance } from "./maintenance.service";

const LABEL = "maint";
const DAY = 86_400_000;
// Every fixture row expires around 2000-01-01 and the job runs "as of" 2000-01-02, so a pass only touches
// rows this file made — other test files' lapsed holds and sessions (all expiring near today) are left alone.
const EXPIRED_AT = new Date("2000-01-01T00:00:00Z");
const NOW = new Date(EXPIRED_AT.getTime() + DAY);
const LATER = new Date(NOW.getTime() + DAY);

describe("runMaintenance", () => {
  let fx: CatalogFixture;

  before(async () => {
    await cleanupCatalogFixtures(LABEL);
    fx = await createCatalogFixture(LABEL, {
      roomTypes: [{ name: "Std", capacity: 2, basePrice: 1000, rooms: 4 }],
    });
  });

  after(() => cleanupCatalogFixtures(LABEL));

  test("expires lapsed PENDING holds only", async () => {
    const [r1, r2, r3, r4] = fx.roomTypes[0]!.roomIds;
    const lapsed = await addBooking(fx, r1!, "2030-01-10", "2030-01-12", "PENDING", EXPIRED_AT);
    const live = await addBooking(fx, r2!, "2030-01-10", "2030-01-12", "PENDING", LATER);
    const noExpiry = await addBooking(fx, r3!, "2030-01-10", "2030-01-12", "PENDING", null);
    const confirmed = await addBooking(fx, r4!, "2030-01-10", "2030-01-12", "CONFIRMED", EXPIRED_AT);

    const result = await runMaintenance(NOW);
    assert.equal(result.expiredHolds, 1);

    const statusOf = async (id: string) =>
      (await prisma.booking.findUniqueOrThrow({ where: { id }, select: { status: true } })).status;
    assert.equal(await statusOf(lapsed.id), "EXPIRED");
    assert.equal(await statusOf(live.id), "PENDING");
    assert.equal(await statusOf(noExpiry.id), "PENDING");
    assert.equal(await statusOf(confirmed.id), "CONFIRMED");

    // Idempotent: a second pass finds nothing left to expire.
    assert.equal((await runMaintenance(NOW)).expiredHolds, 0);
  });

  test("deletes expired sessions and reset tokens, keeps live ones", async () => {
    const session = (expiresAt: Date) =>
      prisma.session.create({
        data: { tokenHash: hashToken(generateToken()), userId: fx.userId, audience: "WEB", expiresAt },
      });
    const resetToken = (expiresAt: Date) =>
      prisma.passwordResetToken.create({
        data: { tokenHash: hashToken(generateToken()), userId: fx.userId, expiresAt },
      });
    const [oldSession, liveSession] = [await session(EXPIRED_AT), await session(LATER)];
    const [oldToken, liveToken] = [await resetToken(EXPIRED_AT), await resetToken(LATER)];

    const result = await runMaintenance(NOW);
    assert.equal(result.deletedSessions, 1);
    assert.equal(result.deletedResetTokens, 1);

    assert.equal(await prisma.session.findUnique({ where: { id: oldSession.id } }), null);
    assert.ok(await prisma.session.findUnique({ where: { id: liveSession.id } }));
    assert.equal(await prisma.passwordResetToken.findUnique({ where: { id: oldToken.id } }), null);
    assert.ok(await prisma.passwordResetToken.findUnique({ where: { id: liveToken.id } }));
  });
});
