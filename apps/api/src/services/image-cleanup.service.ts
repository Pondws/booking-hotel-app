import { getImageStorage, type ImageStorage } from "../lib/storage";
import { prisma } from "../lib/prisma";

/**
 * web-admin uploads a file as soon as it is picked, before the form is saved, so a file can end up unused
 * (form abandoned, image removed, room type deleted). Files younger than this are left alone: their form may
 * still be open.
 */
export const ORPHAN_IMAGE_MIN_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * Deletes stored images that are older than `ORPHAN_IMAGE_MIN_AGE_MS` and that no `HotelImage` / `RoomTypeImage`
 * points at. Lists the storage *before* reading the references, so a file saved into a form meanwhile is seen
 * as in use. Returns how many files were deleted. Started on an interval from `index.ts`.
 */
export async function deleteOrphanImages(
  now: Date = new Date(),
  storage: ImageStorage = getImageStorage(),
): Promise<number> {
  const cutoff = now.getTime() - ORPHAN_IMAGE_MIN_AGE_MS;
  const old = (await storage.list()).filter((o) => o.createdAt.getTime() <= cutoff);
  if (old.length === 0) return 0;

  const [hotelImages, roomTypeImages] = await Promise.all([
    prisma.hotelImage.findMany({ select: { url: true } }),
    prisma.roomTypeImage.findMany({ select: { url: true } }),
  ]);
  const inUse = new Set<string>();
  for (const { url } of [...hotelImages, ...roomTypeImages]) {
    const key = storage.keyOf(url);
    if (key) inUse.add(key);
  }

  const orphans = old.map((o) => o.key).filter((key) => !inUse.has(key));
  if (orphans.length > 0) await storage.remove(orphans);
  return orphans.length;
}
