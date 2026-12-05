import type {
  ChangePasswordInput,
  LoginInput,
  PublicUser,
  RegisterInput,
  UpdateProfileData,
} from "@booking/shared";
import type { Prisma, SessionAudience } from "../generated/prisma/client";
import { AppError } from "../lib/app-error";
import { SESSION_TTL_MS } from "../lib/cookies";
import { hashPassword, verifyPassword } from "../lib/password";
import { isUniqueViolationOn } from "../lib/prisma-errors";
import { prisma } from "../lib/prisma";
import { generateToken, hashToken } from "../lib/session-token";

export type SessionMeta = { ip?: string; userAgent?: string };

const publicUserSelect = {
  id: true,
  email: true,
  name: true,
  phone: true,
  role: true,
} as const satisfies Prisma.UserSelect;

const USER_AGENT_MAX = 255;

/**
 * Hash checked when the email is unknown, so both login failure paths run one
 * scrypt verify and take about the same time. Computed once at module load.
 */
const DUMMY_HASH: Promise<string> = hashPassword("dummy-password-that-never-matches");
// Handled branch so a boot-time scrypt failure is not an unhandled rejection that crashes
// the process; `await DUMMY_HASH` below still rejects normally.
DUMMY_HASH.catch(() => {});

function newSession(audience: SessionAudience, meta: SessionMeta) {
  const token = generateToken();
  const data = {
    tokenHash: hashToken(token),
    audience,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS[audience]),
    userAgent: meta.userAgent?.slice(0, USER_AGENT_MAX) ?? null,
    ip: meta.ip ?? null,
  } satisfies Prisma.SessionCreateWithoutUserInput;
  return { token, data };
}

export async function register(
  input: RegisterInput,
  meta: SessionMeta,
): Promise<{ user: PublicUser; token: string }> {
  const passwordHash = await hashPassword(input.password);
  const { token, data: session } = newSession("WEB", meta);
  try {
    // One nested write: the user and its WEB session are created atomically.
    const user = await prisma.user.create({
      data: {
        email: input.email,
        name: input.name,
        passwordHash,
        role: "CUSTOMER",
        sessions: { create: session },
      },
      select: publicUserSelect,
    });
    return { user, token };
  } catch (err) {
    if (isUniqueViolationOn(err, "email")) {
      throw new AppError(409, "CONFLICT", "Email already registered");
    }
    throw err;
  }
}

export async function login(
  input: LoginInput,
  audience: SessionAudience,
  meta: SessionMeta,
): Promise<{ user: PublicUser; token: string }> {
  const found = await prisma.user.findUnique({
    where: { email: input.email },
    omit: { passwordHash: false },
  });
  // Unknown emails (and Google-only accounts, which have no password) still run one verify, against the dummy hash.
  const valid = await verifyPassword(input.password, found?.passwordHash ?? (await DUMMY_HASH));
  // A deactivated account gets the same answer as a wrong password (checked after the verify, so same timing).
  if (!found || !valid || !found.isActive) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid email or password");
  }
  if (audience === "ADMIN" && found.role !== "ADMIN" && found.role !== "STAFF") {
    throw new AppError(403, "FORBIDDEN", "Staff access only");
  }
  const user: PublicUser = {
    id: found.id,
    email: found.email,
    name: found.name,
    phone: found.phone,
    role: found.role,
  };
  const { token, data } = newSession(audience, meta);
  await prisma.session.create({ data: { ...data, userId: user.id }, select: { id: true } });
  return { user, token };
}

const NO_PASSWORD_MESSAGE = "This account has no password yet";

/** A verified identity from Google's ID token (`sub`, a verified email, display name). */
export type GoogleIdentity = { sub: string; email: string; name: string };

/**
 * Signs a customer in with Google and opens a WEB session. Finds the account by `googleId`; else links
 * the Google account to the customer with the same (Google-verified) email; else creates a customer with
 * no password. Staff / admin emails and deactivated accounts are refused (403 FORBIDDEN).
 */
export async function googleSignIn(
  identity: GoogleIdentity,
  meta: SessionMeta,
): Promise<{ user: PublicUser; token: string }> {
  const email = identity.email.trim().toLowerCase();
  const { token, data: session } = newSession("WEB", meta);
  const refused = () => new AppError(403, "FORBIDDEN", "This account can't sign in with Google");

  const attempt = () =>
    prisma.$transaction(async (tx) => {
      const select = { ...publicUserSelect, isActive: true, googleId: true } as const;
      let found = await tx.user.findUnique({ where: { googleId: identity.sub }, select });
      if (!found) {
        const byEmail = await tx.user.findUnique({ where: { email }, select });
        if (byEmail) {
          // Another Google account already owns this email's user: never re-link silently.
          if (byEmail.googleId !== null || byEmail.role !== "CUSTOMER") throw refused();
          const linked = await tx.user.updateMany({
            where: { id: byEmail.id, googleId: null },
            data: { googleId: identity.sub },
          });
          if (linked.count !== 1) throw refused();
          found = { ...byEmail, googleId: identity.sub };
        } else {
          found = await tx.user.create({
            data: {
              email,
              // registerSchema's name limit; Google may send no name at all
              name: identity.name.trim().slice(0, 120) || email.slice(0, 120),
              googleId: identity.sub,
              role: "CUSTOMER",
            },
            select,
          });
        }
      }
      if (found.role !== "CUSTOMER" || !found.isActive) throw refused();
      await tx.session.create({ data: { ...session, userId: found.id }, select: { id: true } });
      const { isActive: _isActive, googleId: _googleId, ...user } = found;
      return user;
    });

  try {
    return { user: await attempt(), token };
  } catch (err) {
    // Two first sign-ins raced to create / link the same user: the second one finds it on retry.
    if (isUniqueViolationOn(err, "email") || isUniqueViolationOn(err, "google_id")) {
      return { user: await attempt(), token };
    }
    throw err;
  }
}

export async function updateProfile(userId: string, data: UpdateProfileData): Promise<PublicUser> {
  return prisma.user.update({
    where: { id: userId },
    data: { name: data.name, phone: data.phone },
    select: publicUserSelect,
  });
}

/**
 * Checks the current password, then sets the new hash and deletes every other session of the user
 * (both audiences) and any outstanding password-reset link in one transaction — an emailed link must not
 * outlive a password change. The session making the request stays signed in.
 */
export async function changePassword(
  userId: string,
  sessionId: string,
  input: ChangePasswordInput,
): Promise<void> {
  const found = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    omit: { passwordHash: false },
  });
  if (found.passwordHash === null) {
    // Signed up with Google: there is no current password to check. Forgot-password sets the first one.
    throw new AppError(400, "VALIDATION_FAILED", NO_PASSWORD_MESSAGE, {
      formErrors: [NO_PASSWORD_MESSAGE],
      fieldErrors: {},
    });
  }
  if (!(await verifyPassword(input.currentPassword, found.passwordHash))) {
    const message = "Current password is incorrect";
    throw new AppError(400, "VALIDATION_FAILED", message, {
      formErrors: [],
      fieldErrors: { currentPassword: [message] },
    });
  }
  const passwordHash = await hashPassword(input.newPassword);
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash }, select: { id: true } }),
    prisma.session.deleteMany({ where: { userId, id: { not: sessionId } } }),
    prisma.passwordResetToken.deleteMany({ where: { userId } }),
  ]);
}

export async function logout(sessionId: string): Promise<void> {
  await prisma.session.deleteMany({ where: { id: sessionId } });
}

export async function resolveSession(
  token: string,
  audience: SessionAudience,
): Promise<{ user: PublicUser; sessionId: string } | null> {
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      id: true,
      audience: true,
      expiresAt: true,
      user: { select: { ...publicUserSelect, isActive: true } },
    },
  });
  if (!session) return null;
  // Deactivation deletes sessions too; this check also covers a session created in a race with it.
  if (session.expiresAt.getTime() <= Date.now() || !session.user.isActive) {
    await prisma.session.deleteMany({ where: { id: session.id } });
    return null;
  }
  if (session.audience !== audience) return null;
  const { isActive: _isActive, ...user } = session.user;
  return { user, sessionId: session.id };
}
