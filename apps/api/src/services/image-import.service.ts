import { IMAGE_UPLOAD_MAX_BYTES, type ImageFolder } from "@booking/shared";
import { prisma } from "../lib/prisma";
import { getImageStorage, type ImageStorage } from "../lib/storage";
import { saveImage } from "./upload.service";

export type ImageImportResult = {
  /** Rows now pointing at a copy in storage. */
  updated: number;
  /** Distinct source URLs that couldn't be copied (rows left as they were). */
  failed: number;
};

type Fetch = (input: string, init: RequestInit) => Promise<Response>;

const DOWNLOAD_TIMEOUT_MS = 30_000;

/**
 * Copies every hotel / room type image that lives outside our storage (e.g. the seed's picsum.photos URLs)
 * into storage — `hotels/` or `room-types/` — and points the row at the copy. Idempotent: a row already in
 * storage is skipped, so it can be re-run after a failure. A URL used by several rows is copied once.
 * A row is updated only if its URL hasn't changed meanwhile. Needs storage that answers with absolute URLs
 * (STORAGE_PROVIDER=supabase). `hotelIds` limits it to those hotels and their room types (tests).
 */
export async function importExternalImages(
  opts: { storage?: ImageStorage; fetchImpl?: Fetch; hotelIds?: string[] } = {},
): Promise<ImageImportResult> {
  const storage = opts.storage ?? getImageStorage();
  if (storage.name !== "supabase") {
    throw new Error("Importing images needs STORAGE_PROVIDER=supabase (local storage has no absolute URL)");
  }
  const fetchImpl = opts.fetchImpl ?? fetch;
  const hotelScope = opts.hotelIds ? { hotelId: { in: opts.hotelIds } } : {};

  const [hotelImages, roomTypeImages] = await Promise.all([
    prisma.hotelImage.findMany({ where: hotelScope, select: { id: true, url: true }, orderBy: { id: "asc" } }),
    prisma.roomTypeImage.findMany({
      where: opts.hotelIds ? { roomType: hotelScope } : {},
      select: { id: true, url: true },
      orderBy: { id: "asc" },
    }),
  ]);

  const copies = new Map<string, string | null>(); // source URL → stored URL (null = failed)
  const copy = async (url: string, folder: ImageFolder): Promise<string | null> => {
    if (!copies.has(url)) copies.set(url, await download(url, folder, storage, fetchImpl));
    return copies.get(url) ?? null;
  };

  let updated = 0;
  const external = (rows: { id: string; url: string }[]) => rows.filter((r) => storage.keyOf(r.url) === null);
  for (const row of external(hotelImages)) {
    const stored = await copy(row.url, "hotels");
    if (!stored) continue;
    const { count } = await prisma.hotelImage.updateMany({
      where: { id: row.id, url: row.url },
      data: { url: stored },
    });
    updated += count;
  }
  for (const row of external(roomTypeImages)) {
    const stored = await copy(row.url, "room-types");
    if (!stored) continue;
    const { count } = await prisma.roomTypeImage.updateMany({
      where: { id: row.id, url: row.url },
      data: { url: stored },
    });
    updated += count;
  }

  const failed = [...copies.values()].filter((v) => v === null).length;
  return { updated, failed };
}

/** Downloads one image and stores it through the upload checks; null (logged) when it can't. */
async function download(url: string, folder: ImageFolder, storage: ImageStorage, fetchImpl: Fetch) {
  try {
    const res = await fetchImpl(url, { redirect: "follow", signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const declared = Number(res.headers.get("content-length") ?? 0);
    if (declared > IMAGE_UPLOAD_MAX_BYTES) throw new Error("too large");
    const body = Buffer.from(await res.arrayBuffer());
    const stored = await saveImage(body, res.headers.get("content-type") ?? undefined, folder, storage);
    if (stored.startsWith("/")) throw new Error("storage returned a relative path");
    return stored;
  } catch (err) {
    console.error(`[images:import] couldn't copy ${url}: ${err instanceof Error ? err.message : "unknown error"}`);
    return null;
  }
}
