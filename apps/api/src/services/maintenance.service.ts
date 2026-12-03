import type { PaymentProvider } from "../lib/payments";
import { prisma } from "../lib/prisma";
import { retryStrandedRefunds } from "./payment.service";

export type MaintenanceResult = {
  expiredHolds: number;
  deletedSessions: number;
  deletedResetTokens: number;
  /** Stranded charges (SUCCEEDED on a CANCELLED/EXPIRED booking) refunded on retry. */
  refundedPayments: number;
};

/**
 * Flips every PENDING hold whose `expiresAt` has passed to EXPIRED. Reads already treat a lapsed hold as
 * EXPIRED (and availability ignores it); this makes the stored status agree, so admin lists, the dashboard
 * and anything else that filters on `status` stop seeing stale PENDING rows. A hold with `expiresAt = null`
 * never lapses. Idempotent, so it is safe to run on several instances at once.
 */
export async function expireLapsedHolds(now: Date = new Date()): Promise<number> {
  const { count } = await prisma.booking.updateMany({
    where: { status: "PENDING", expiresAt: { lte: now } },
    data: { status: "EXPIRED" },
  });
  return count;
}

/** Deletes sessions past `expiresAt` (`loadSession` already rejects them; this only reclaims the rows). */
export async function deleteExpiredSessions(now: Date = new Date()): Promise<number> {
  const { count } = await prisma.session.deleteMany({ where: { expiresAt: { lte: now } } });
  return count;
}

/** Deletes password-reset tokens past `expiresAt` — used or not, they can no longer reset anything. */
export async function deleteExpiredResetTokens(now: Date = new Date()): Promise<number> {
  const { count } = await prisma.passwordResetToken.deleteMany({ where: { expiresAt: { lte: now } } });
  return count;
}

/** One maintenance pass; started on an interval from `index.ts`. */
export async function runMaintenance(
  now: Date = new Date(),
  opts: { provider?: PaymentProvider } = {},
): Promise<MaintenanceResult> {
  const expiredHolds = await expireLapsedHolds(now);
  const deletedSessions = await deleteExpiredSessions(now);
  const deletedResetTokens = await deleteExpiredResetTokens(now);
  // After expiring holds: a charge that landed on a lapsed hold is stranded on an EXPIRED booking.
  const refundedPayments = await retryStrandedRefunds(now, opts);
  return { expiredHolds, deletedSessions, deletedResetTokens, refundedPayments };
}
