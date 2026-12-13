import type {
  AdminHotel,
  AdminHotelListQuery,
  AdminHotelSort,
  AdminHotelSummary,
  HotelDeleteBlocker,
  HotelAmenitiesInput,
  HotelContentData,
  HotelImagesInput,
  Paginated,
  PublicUser,
  SortDirection,
  UpdateHotelData,
} from "@booking/shared";
import type { Prisma } from "../generated/prisma/client";
import { AppError } from "../lib/app-error";
import { prisma } from "../lib/prisma";
import { imageOrder } from "../lib/image-order";
import { isForeignKeyViolation, isRecordNotFound } from "../lib/prisma-errors";
import { assertAmenityScope } from "./amenity.service";
import { hotelSnapshot, recordAudit } from "./audit.service";
import { assertStoredImages } from "./upload.service";

export const adminHotelSelect = {
  id: true,
  name: true,
  slug: true,
  city: true,
  address: true,
  description: true,
  currency: true,
  checkInTime: true,
  checkOutTime: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  images: {
    select: { id: true, url: true, alt: true, sortOrder: true },
    orderBy: [...imageOrder],
  },
  amenities: {
    select: { amenity: { select: { id: true, code: true, name: true } } },
    orderBy: { amenity: { name: "asc" } },
  },
} satisfies Prisma.HotelSelect;

export type AdminHotelRow = Prisma.HotelGetPayload<{ select: typeof adminHotelSelect }>;

type DeleteState = Pick<AdminHotel, "hasBookings" | "deleteBlockers" | "deletable">;

export function toAdminHotel(row: AdminHotelRow, state: DeleteState): AdminHotel {
  return {
    ...row,
    ...state,
    amenities: row.amenities.map((a) => a.amenity),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Archived hotels are gone for every admin read and write (guests' bookings still point at them). */
const notArchived = { archivedAt: null } satisfies Prisma.HotelWhereInput;

/**
 * Delete state of each hotel in `hotelIds` — four queries however many hotels. A PENDING hold only counts
 * while it hasn't lapsed (maintenance expires lapsed ones); CONFIRMED includes guests in house.
 */
async function deleteStates(hotelIds: string[], now = new Date()): Promise<Map<string, DeleteState>> {
  const roomTypesWith = (booking: Prisma.BookingWhereInput) =>
    prisma.roomType.findMany({
      where: { hotelId: { in: hotelIds }, rooms: { some: { bookings: { some: booking } } } },
      select: { hotelId: true },
      distinct: ["hotelId"],
    });
  const [booked, active, refund, support] = await Promise.all([
    roomTypesWith({}),
    roomTypesWith({
      OR: [{ status: "CONFIRMED" }, { status: "PENDING", expiresAt: { gt: now } }],
    }),
    // Cancelled / expired after paying, refund not through yet (maintenance retries it)
    roomTypesWith({ status: { in: ["CANCELLED", "EXPIRED"] }, payments: { some: { status: "SUCCEEDED" } } }),
    prisma.supportRequest.findMany({
      where: { hotelId: { in: hotelIds }, status: "OPEN" },
      select: { hotelId: true },
      distinct: ["hotelId"],
    }),
  ]);
  const ids = (rows: { hotelId: string }[]) => new Set(rows.map((r) => r.hotelId));
  const [bookedIds, activeIds, refundIds, supportIds] = [booked, active, refund, support].map(ids);
  return new Map(
    hotelIds.map((id) => {
      const deleteBlockers: HotelDeleteBlocker[] = [];
      if (activeIds.has(id)) deleteBlockers.push("ACTIVE_BOOKINGS");
      if (refundIds.has(id)) deleteBlockers.push("PENDING_REFUND");
      if (supportIds.has(id)) deleteBlockers.push("OPEN_SUPPORT");
      return [id, { hasBookings: bookedIds.has(id), deleteBlockers, deletable: deleteBlockers.length === 0 }];
    }),
  );
}

async function deleteStateOf(hotelId: string): Promise<DeleteState> {
  const state = (await deleteStates([hotelId])).get(hotelId);
  if (!state) throw new Error("unreachable: deleteStates returns every id");
  return state;
}

/** The list's column sort, name then id as tiebreakers; no sort = by name. Status ascending = active first. */
function hotelSortOrder(sort: AdminHotelSort | undefined, dir: SortDirection): Prisma.HotelOrderByWithRelationInput[] {
  const byName: Prisma.HotelOrderByWithRelationInput[] = [{ name: dir }, { id: dir }];
  switch (sort) {
    case undefined:
      return [{ name: "asc" }, { id: "asc" }];
    case "name":
      return byName;
    case "city":
      return [{ city: dir }, ...byName];
    case "status":
      return [{ isActive: dir === "asc" ? "desc" : "asc" }, ...byName];
    case "updated":
      return [{ updatedAt: dir }, { id: dir }];
  }
}

export async function listAdminHotels(
  user: PublicUser,
  query: AdminHotelListQuery,
): Promise<Paginated<AdminHotelSummary>> {
  const { q, status, page, pageSize, sort, dir } = query;
  const where: Prisma.HotelWhereInput = {
    ...notArchived,
    ...(user.role === "STAFF" && { staff: { some: { userId: user.id } } }),
    ...(q !== undefined && {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { city: { contains: q, mode: "insensitive" } },
      ],
    }),
    ...(status !== "all" && { isActive: status === "active" }),
  };

  const [total, hotels] = await prisma.$transaction([
    prisma.hotel.count({ where }),
    prisma.hotel.findMany({
      where,
      orderBy: hotelSortOrder(sort, dir),
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        name: true,
        slug: true,
        city: true,
        isActive: true,
        updatedAt: true,
        images: { select: { url: true, alt: true }, orderBy: [...imageOrder], take: 1 },
      },
    }),
  ]);
  const states = await deleteStates(hotels.map((h) => h.id));

  return {
    items: hotels.map((h) => {
      const state = states.get(h.id);
      if (!state) throw new Error("unreachable: deleteStates returns every id");
      return {
        id: h.id,
        name: h.name,
        slug: h.slug,
        city: h.city,
        isActive: h.isActive,
        coverImage: h.images[0] ?? null,
        ...state,
        updatedAt: h.updatedAt.toISOString(),
      };
    }),
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getAdminHotel(hotelId: string): Promise<AdminHotel> {
  const row = await prisma.hotel.findFirst({ where: { id: hotelId, ...notArchived }, select: adminHotelSelect });
  if (!row) throw new AppError(404, "NOT_FOUND", "Hotel not found");
  return toAdminHotel(row, await deleteStateOf(hotelId));
}

// Explicit existence check so a missing (or archived) hotel is a clean 404 (not a Prisma error) before any write.
export async function assertHotelExists(hotelId: string): Promise<void> {
  const found = await prisma.hotel.findFirst({ where: { id: hotelId, ...notArchived }, select: { id: true } });
  if (!found) throw new AppError(404, "NOT_FOUND", "Hotel not found");
}

/** Reads the hotel as it is now, records the change from `before` (null = just created) and returns it. */
export async function auditHotel(actor: PublicUser, hotelId: string, before: AdminHotel | null): Promise<AdminHotel> {
  const after = await getAdminHotel(hotelId);
  await recordAudit({
    actor,
    entityType: "HOTEL",
    entityId: hotelId,
    entityLabel: after.name,
    hotelId,
    before: before && hotelSnapshot(before),
    after: hotelSnapshot(after),
  });
  return after;
}

/** Updates editable details only — slug and currency are never touched. */
export async function updateAdminHotel(
  actor: PublicUser,
  hotelId: string,
  data: UpdateHotelData,
): Promise<AdminHotel> {
  const before = await getAdminHotel(hotelId);
  const { name, city, address, description, checkInTime, checkOutTime } = data;
  await prisma.hotel.update({
    where: { id: hotelId },
    data: { name, city, address, description, checkInTime, checkOutTime },
  });
  return auditHotel(actor, hotelId, before);
}

export async function replaceHotelImages(
  actor: PublicUser,
  hotelId: string,
  input: HotelImagesInput,
): Promise<AdminHotel> {
  const before = await getAdminHotel(hotelId);
  assertStoredImages(
    input.images.map((i) => i.url),
    before.images.map((i) => i.url),
  );
  await prisma.$transaction([
    prisma.hotelImage.deleteMany({ where: { hotelId } }),
    prisma.hotelImage.createMany({
      data: input.images.map((img, index) => ({
        hotelId,
        url: img.url,
        alt: img.alt ?? null,
        sortOrder: index,
      })),
    }),
  ]);
  return auditHotel(actor, hotelId, before);
}

/** Every id must exist and be a HOTEL-scope amenity (the DB doesn't check scope). Ids are unique (zod). */
export function assertHotelAmenityIds(amenityIds: string[]): Promise<void> {
  return assertAmenityScope(amenityIds, "HOTEL");
}

export async function replaceHotelAmenities(
  actor: PublicUser,
  hotelId: string,
  input: HotelAmenitiesInput,
): Promise<AdminHotel> {
  const before = await getAdminHotel(hotelId);
  await assertHotelAmenityIds(input.amenityIds);
  await prisma.$transaction([
    prisma.hotelAmenity.deleteMany({ where: { hotelId } }),
    prisma.hotelAmenity.createMany({
      data: input.amenityIds.map((amenityId) => ({ hotelId, amenityId })),
    }),
  ]);
  return auditHotel(actor, hotelId, before);
}

/** Saves details, times, the ordered image list and the amenity set together — all or nothing. */
export async function saveHotelContent(
  actor: PublicUser,
  hotelId: string,
  data: HotelContentData,
): Promise<AdminHotel> {
  const before = await getAdminHotel(hotelId);
  assertStoredImages(
    data.images.map((i) => i.url),
    before.images.map((i) => i.url),
  );
  await assertHotelAmenityIds(data.amenityIds);
  const { name, city, address, description, checkInTime, checkOutTime, images, amenityIds } = data;
  await prisma.$transaction([
    prisma.hotel.update({
      where: { id: hotelId },
      data: { name, city, address, description, checkInTime, checkOutTime },
    }),
    prisma.hotelImage.deleteMany({ where: { hotelId } }),
    prisma.hotelImage.createMany({
      data: images.map((img, index) => ({ hotelId, url: img.url, alt: img.alt ?? null, sortOrder: index })),
    }),
    prisma.hotelAmenity.deleteMany({ where: { hotelId } }),
    prisma.hotelAmenity.createMany({ data: amenityIds.map((amenityId) => ({ hotelId, amenityId })) }),
  ]);
  return auditHotel(actor, hotelId, before);
}

const BLOCKER_MESSAGES: Record<HotelDeleteBlocker, string> = {
  ACTIVE_BOOKINGS: "This hotel has bookings that haven't finished yet, so it can't be deleted.",
  PENDING_REFUND: "This hotel has a cancelled booking whose refund hasn't gone through, so it can't be deleted.",
  OPEN_SUPPORT: "This hotel has unanswered support requests, so it can't be deleted.",
};
const blocked = (blocker: HotelDeleteBlocker) => new AppError(409, "CONFLICT", BLOCKER_MESSAGES[blocker]);
const stillActive = () => new AppError(409, "CONFLICT", "Deactivate the hotel before deleting it.");

/**
 * ADMIN only, once the hotel is deactivated (an inactive hotel takes no new bookings) and nothing in
 * `deleteBlockers` is left. Then:
 * - never booked → removed: rate periods, rooms and room types (`onDelete: Restrict`, so they go first) and
 *   the hotel in one transaction; images, amenity links, staff assignments, promotions and wishlist items
 *   cascade; its audit rows keep their history (hotelId → null).
 * - booked before → archived (`archivedAt`): the row and its rooms stay, so guests' bookings, payments, points
 *   and reviews keep their hotel; staff assignments and wishlist items go, and admin reads treat it as gone.
 * Both writes are conditional on `isActive = false` inside the transaction, so a reactivation race rolls back
 * (P2025 → 409); a booking can't appear in between because inactive hotels can't be booked (FK backstop → 409).
 */
export async function deleteHotel(actor: PublicUser, hotelId: string, now = new Date()): Promise<void> {
  const before = await getAdminHotel(hotelId);
  if (before.isActive) throw stillActive();
  const [blocker] = before.deleteBlockers;
  if (blocker) throw blocked(blocker);
  const inactive = { id: hotelId, isActive: false, archivedAt: null };
  try {
    if (before.hasBookings) {
      await prisma.$transaction([
        prisma.hotel.update({ where: inactive, data: { archivedAt: now } }),
        prisma.hotelStaff.deleteMany({ where: { hotelId } }),
        prisma.wishlistItem.deleteMany({ where: { hotelId } }),
      ]);
    } else {
      const roomType = { hotelId };
      await prisma.$transaction([
        prisma.ratePeriod.deleteMany({ where: { roomType } }),
        prisma.room.deleteMany({ where: { roomType } }),
        prisma.roomType.deleteMany({ where: roomType }),
        prisma.hotel.delete({ where: inactive }),
      ]);
    }
  } catch (err) {
    if (isForeignKeyViolation(err)) throw blocked("ACTIVE_BOOKINGS");
    if (isRecordNotFound(err)) throw stillActive();
    throw err;
  }
  await recordAudit({
    actor,
    entityType: "HOTEL",
    entityId: hotelId,
    entityLabel: before.name,
    // A removed hotel row is gone, so the entry can't point at it; an archived one still exists
    hotelId: before.hasBookings ? hotelId : null,
    before: hotelSnapshot(before),
    after: null,
  });
}

export async function setHotelStatus(actor: PublicUser, hotelId: string, isActive: boolean): Promise<AdminHotel> {
  const before = await getAdminHotel(hotelId);
  await prisma.hotel.update({ where: { id: hotelId }, data: { isActive } });
  return auditHotel(actor, hotelId, before);
}
