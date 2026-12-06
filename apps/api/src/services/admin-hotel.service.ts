import type {
  AdminHotel,
  AdminHotelListQuery,
  AdminHotelSummary,
  HotelAmenitiesInput,
  HotelContentData,
  HotelImagesInput,
  Paginated,
  PublicUser,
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
  roomTypes: bookedRoomTypeSelect(),
} satisfies Prisma.HotelSelect;

/** At most one room type that has a booking (any status) — empty = the hotel can be deleted. */
function bookedRoomTypeSelect() {
  return {
    where: { rooms: { some: { bookings: { some: {} } } } },
    select: { id: true },
    take: 1,
  } satisfies Prisma.Hotel$roomTypesArgs;
}

export type AdminHotelRow = Prisma.HotelGetPayload<{ select: typeof adminHotelSelect }>;

export function toAdminHotel(row: AdminHotelRow): AdminHotel {
  const { roomTypes, ...rest } = row;
  return {
    ...rest,
    amenities: row.amenities.map((a) => a.amenity),
    deletable: roomTypes.length === 0,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listAdminHotels(
  user: PublicUser,
  query: AdminHotelListQuery,
): Promise<Paginated<AdminHotelSummary>> {
  const { q, status, page, pageSize } = query;
  const where: Prisma.HotelWhereInput = {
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
      orderBy: [{ name: "asc" }, { id: "asc" }],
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
        roomTypes: bookedRoomTypeSelect(),
      },
    }),
  ]);

  return {
    items: hotels.map((h) => ({
      id: h.id,
      name: h.name,
      slug: h.slug,
      city: h.city,
      isActive: h.isActive,
      coverImage: h.images[0] ?? null,
      deletable: h.roomTypes.length === 0,
      updatedAt: h.updatedAt.toISOString(),
    })),
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getAdminHotel(hotelId: string): Promise<AdminHotel> {
  const row = await prisma.hotel.findUnique({ where: { id: hotelId }, select: adminHotelSelect });
  if (!row) throw new AppError(404, "NOT_FOUND", "Hotel not found");
  return toAdminHotel(row);
}

// Explicit existence check so a missing hotel is a clean 404 (not a Prisma error) before any write.
export async function assertHotelExists(hotelId: string): Promise<void> {
  const found = await prisma.hotel.findUnique({ where: { id: hotelId }, select: { id: true } });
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

const hasBookings = () =>
  new AppError(409, "CONFLICT", "This hotel has bookings, so it can't be deleted. Deactivate it instead.");
const stillActive = () => new AppError(409, "CONFLICT", "Deactivate the hotel before deleting it.");

/**
 * ADMIN only, only once the hotel is deactivated, and only while no booking (any status) was ever made at it —
 * bookings keep the guest's history and payments. Deletes the hotel with its room types, rooms and rate periods
 * (those are `onDelete: Restrict`, so they go first) in one transaction; images, amenity links, staff
 * assignments, promotions and wishlist items cascade, and the hotel's audit rows keep their history
 * (hotelId → null). Races are caught inside the transaction: a booking made after the check fails the
 * `Booking.room` Restrict FK, and a reactivation makes the conditional hotel delete miss (P2025) — both → 409.
 */
export async function deleteHotel(actor: PublicUser, hotelId: string): Promise<void> {
  const before = await getAdminHotel(hotelId);
  if (before.isActive) throw stillActive();
  if (!before.deletable) throw hasBookings();
  const roomType = { hotelId };
  try {
    await prisma.$transaction([
      prisma.ratePeriod.deleteMany({ where: { roomType } }),
      prisma.room.deleteMany({ where: { roomType } }),
      prisma.roomType.deleteMany({ where: roomType }),
      prisma.hotel.delete({ where: { id: hotelId, isActive: false } }),
    ]);
  } catch (err) {
    if (isForeignKeyViolation(err)) throw hasBookings();
    if (isRecordNotFound(err)) throw stillActive();
    throw err;
  }
  await recordAudit({
    actor,
    entityType: "HOTEL",
    entityId: hotelId,
    entityLabel: before.name,
    // The hotel row is gone, so the entry can't point at it
    hotelId: null,
    before: hotelSnapshot(before),
    after: null,
  });
}

export async function setHotelStatus(actor: PublicUser, hotelId: string, isActive: boolean): Promise<AdminHotel> {
  const before = await getAdminHotel(hotelId);
  await prisma.hotel.update({ where: { id: hotelId }, data: { isActive } });
  return auditHotel(actor, hotelId, before);
}
