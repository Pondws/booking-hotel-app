import type {
  AdminStaff,
  AdminStaffListQuery,
  AdminStaffSort,
  AdminStaffSummary,
  CreateStaffData,
  Paginated,
  PublicUser,
  SortDirection,
  UpdateStaffData,
} from "@booking/shared";
import type { Prisma } from "../generated/prisma/client";
import { AppError } from "../lib/app-error";
import { hashPassword } from "../lib/password";
import { isUniqueViolationOn } from "../lib/prisma-errors";
import { prisma } from "../lib/prisma";
import { recordAudit, staffSnapshot } from "./audit.service";

const hotelOrder = [{ hotel: { name: "asc" } }, { hotelId: "asc" }] as const satisfies
  Prisma.HotelStaffOrderByWithRelationInput[];

const staffSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  staffOf: {
    orderBy: [...hotelOrder],
    select: { hotel: { select: { id: true, name: true, city: true, isActive: true } } },
  },
} as const satisfies Prisma.UserSelect;

type StaffRow = Prisma.UserGetPayload<{ select: typeof staffSelect }>;

function toAdminStaff(u: StaffRow): AdminStaff {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    hotels: u.staffOf.map((s) => s.hotel),
    isActive: u.isActive,
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString(),
  };
}

const notFound = () => new AppError(404, "NOT_FOUND", "Staff member not found");

/** The list's column sort, name then id as tiebreakers; no sort = by name. Status ascending = active first. */
function staffSortOrder(sort: AdminStaffSort | undefined, dir: SortDirection): Prisma.UserOrderByWithRelationInput[] {
  const byName: Prisma.UserOrderByWithRelationInput[] = [{ name: dir }, { id: dir }];
  switch (sort) {
    case undefined:
      return [{ name: "asc" }, { id: "asc" }];
    case "name":
      return byName;
    case "email":
      return [{ email: dir }, { id: dir }];
    case "hotels":
      return [{ staffOf: { _count: dir } }, ...byName];
    case "status":
      return [{ isActive: dir === "asc" ? "desc" : "asc" }, ...byName];
  }
}

export async function listStaff(query: AdminStaffListQuery): Promise<Paginated<AdminStaffSummary>> {
  const { q, status, hotelId, page, pageSize, sort, dir } = query;
  const where: Prisma.UserWhereInput = {
    role: "STAFF",
    ...(status !== "all" && { isActive: status === "active" }),
    ...(hotelId !== undefined && { staffOf: { some: { hotelId } } }),
    ...(q !== undefined && {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ],
    }),
  };
  const [total, users] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: staffSortOrder(sort, dir),
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        createdAt: true,
        staffOf: { orderBy: [...hotelOrder], select: { hotel: { select: { id: true, name: true } } } },
      },
    }),
  ]);
  return {
    items: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      hotels: u.staffOf.map((s) => s.hotel),
      isActive: u.isActive,
      createdAt: u.createdAt.toISOString(),
    })),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

/** Only STAFF users are exposed here; an ADMIN / CUSTOMER id is a 404. */
export async function getStaff(userId: string): Promise<AdminStaff> {
  const user = await prisma.user.findFirst({ where: { id: userId, role: "STAFF" }, select: staffSelect });
  if (!user) throw notFound();
  return toAdminStaff(user);
}

/** Reads the staff member as they are now, records the change from `before` (null = just created). Staff rows are ADMIN only, so no hotel. */
async function auditStaff(actor: PublicUser, userId: string, before: AdminStaff | null): Promise<AdminStaff> {
  const after = await getStaff(userId);
  await recordAudit({
    actor,
    entityType: "STAFF",
    entityId: userId,
    entityLabel: after.name,
    hotelId: null,
    before: before && staffSnapshot(before),
    after: staffSnapshot(after),
  });
  return after;
}

export async function createStaff(actor: PublicUser, data: CreateStaffData): Promise<AdminStaff> {
  const passwordHash = await hashPassword(data.password);
  let userId: string;
  try {
    const user = await prisma.user.create({
      data: { name: data.name, email: data.email, phone: data.phone, passwordHash, role: "STAFF" },
      select: { id: true },
    });
    userId = user.id;
  } catch (err) {
    if (isUniqueViolationOn(err, "email")) {
      const message = "Email already registered";
      throw new AppError(409, "CONFLICT", message, { formErrors: [], fieldErrors: { email: [message] } });
    }
    throw err;
  }
  return auditStaff(actor, userId, null);
}

export async function updateStaff(actor: PublicUser, userId: string, data: UpdateStaffData): Promise<AdminStaff> {
  const before = await getStaff(userId);
  const { count } = await prisma.user.updateMany({
    where: { id: userId, role: "STAFF" },
    data: { name: data.name, phone: data.phone },
  });
  if (count === 0) throw notFound();
  return auditStaff(actor, userId, before);
}

export async function assignHotel(actor: PublicUser, userId: string, hotelId: string): Promise<AdminStaff> {
  const before = await getStaff(userId);
  // An archived (deleted) hotel can't get staff back
  const hotel = await prisma.hotel.count({ where: { id: hotelId, archivedAt: null } });
  if (hotel === 0) throw new AppError(404, "NOT_FOUND", "Hotel not found");
  const existing = await prisma.hotelStaff.count({ where: { userId, hotelId } });
  if (existing > 0) throw new AppError(409, "CONFLICT", "This staff member already works at this hotel");
  // A concurrent duplicate hits @@unique([userId, hotelId]) → P2002 → 409 from the error handler.
  await prisma.hotelStaff.create({ data: { userId, hotelId }, select: { id: true } });
  return auditStaff(actor, userId, before);
}

/** Access ends on the next request — `canAccessHotel` reads `HotelStaff` every time. */
export async function removeHotel(actor: PublicUser, userId: string, hotelId: string): Promise<void> {
  const before = await getStaff(userId);
  const { count } = await prisma.hotelStaff.deleteMany({ where: { userId, hotelId } });
  if (count === 0) throw new AppError(404, "NOT_FOUND", "This staff member doesn't work at this hotel");
  await auditStaff(actor, userId, before);
}

/**
 * Deactivating revokes every session of the staff member in the same transaction, so they're out on their
 * next request (`resolveSession` also refuses inactive users). An ADMIN can't deactivate themselves.
 */
export async function setStaffActive(actor: PublicUser, userId: string, isActive: boolean): Promise<AdminStaff> {
  if (userId === actor.id) throw new AppError(409, "CONFLICT", "You can't deactivate your own account");
  const before = await getStaff(userId);
  const [{ count }] = await prisma.$transaction([
    prisma.user.updateMany({ where: { id: userId, role: "STAFF" }, data: { isActive } }),
    ...(isActive ? [] : [prisma.session.deleteMany({ where: { userId } })]),
  ]);
  if (count === 0) throw notFound();
  return auditStaff(actor, userId, before);
}

/** Sets a temporary password chosen by the ADMIN and signs the staff member out everywhere. */
export async function resetStaffPassword(actor: PublicUser, userId: string, password: string): Promise<void> {
  const staff = await getStaff(userId);
  const passwordHash = await hashPassword(password);
  const [{ count }] = await prisma.$transaction([
    prisma.user.updateMany({ where: { id: userId, role: "STAFF" }, data: { passwordHash } }),
    prisma.session.deleteMany({ where: { userId } }),
  ]);
  if (count === 0) throw notFound();
  // The snapshot has no password field, so record the reset itself (never the value).
  await recordAudit({
    actor,
    entityType: "STAFF",
    entityId: userId,
    entityLabel: staff.name,
    hotelId: null,
    before: { password: null },
    after: { password: "reset" },
  });
}
