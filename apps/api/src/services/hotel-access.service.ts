import type { PublicUser } from "@booking/shared";
import { prisma } from "../lib/prisma";

/** ADMIN can access every hotel; STAFF only hotels they are assigned to. */
export async function canAccessHotel(user: PublicUser, hotelId: string): Promise<boolean> {
  if (user.role === "ADMIN") return true;
  if (user.role !== "STAFF") return false;
  const count = await prisma.hotelStaff.count({
    where: { userId: user.id, hotelId },
  });
  return count > 0;
}

/** True for a hotel an ADMIN deleted while it had bookings (`archivedAt` set). Missing hotels are false. */
export async function isArchivedHotel(hotelId: string): Promise<boolean> {
  const count = await prisma.hotel.count({ where: { id: hotelId, archivedAt: { not: null } } });
  return count > 0;
}
