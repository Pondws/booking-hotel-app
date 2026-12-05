import { timingSafeEqual } from "node:crypto";
import {
  safeNextPath,
  type ChangePasswordInput,
  type ForgotPasswordData,
  type GoogleCallbackQuery,
  type GoogleLoginError,
  type LoginInput,
  type RegisterInput,
  type ResetPasswordInput,
  type UpdateProfileData,
} from "@booking/shared";
import type { CookieOptions, Request, RequestHandler, Response } from "express";
import { z } from "zod";
import { env } from "../env";
import type { SessionAudience } from "../generated/prisma/client";
import { AppError } from "../lib/app-error";
import { clearSessionCookie, readCookie, SESSION_TTL_MS, setSessionCookie } from "../lib/cookies";
import {
  exchangeGoogleCode,
  googleAuthUrl,
  googleConfig,
  GoogleAuthError,
  randomUrlToken,
} from "../lib/google-oauth";
import { noContent, ok } from "../lib/http";
import * as authService from "../services/auth.service";
import * as passwordResetService from "../services/password-reset.service";

function sessionMeta(req: Request): authService.SessionMeta {
  const meta: authService.SessionMeta = {};
  if (req.ip) meta.ip = req.ip;
  const userAgent = req.get("user-agent");
  if (userAgent) meta.userAgent = userAgent;
  return meta;
}

// Bodies below are already parsed by validate().
export async function register(
  req: Request<Record<string, string>, unknown, RegisterInput>,
  res: Response,
) {
  const { user, token } = await authService.register(req.body, sessionMeta(req));
  setSessionCookie(res, "WEB", token, SESSION_TTL_MS.WEB);
  ok(res, user, 201);
}

export const login =
  (audience: SessionAudience): RequestHandler<Record<string, string>, unknown, LoginInput> =>
  async (req, res) => {
    const { user, token } = await authService.login(req.body, audience, sessionMeta(req));
    setSessionCookie(res, audience, token, SESSION_TTL_MS[audience]);
    ok(res, user);
  };

export const logout =
  (audience: SessionAudience): RequestHandler =>
  async (req, res) => {
    if (req.auth) await authService.logout(req.auth.sessionId);
    clearSessionCookie(res, audience);
    noContent(res);
  };

function currentAuth(req: Request): NonNullable<Request["auth"]> {
  if (!req.auth) throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  return req.auth;
}

export function me(req: Request, res: Response) {
  ok(res, currentAuth(req).user);
}

type Body<T> = Request<Record<string, string>, unknown, T>;

export async function updateProfile(req: Body<UpdateProfileData>, res: Response) {
  ok(res, await authService.updateProfile(currentAuth(req).user.id, req.body));
}

/** Revokes every other session; the one making the request stays signed in. */
export async function changePassword(req: Body<ChangePasswordInput>, res: Response) {
  const { user, sessionId } = currentAuth(req);
  await authService.changePassword(user.id, sessionId, req.body);
  noContent(res);
}

// ---------- Google sign-in (browser navigations: every outcome is a redirect) ----------

const GOOGLE_COOKIE = "g_oauth";
const GOOGLE_COOKIE_PATH = "/api/auth/google";
const GOOGLE_COOKIE_TTL_MS = 10 * 60 * 1000;

const googleCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: "lax", // sent on Google's top-level redirect back to the callback
  path: GOOGLE_COOKIE_PATH,
  secure: env.NODE_ENV === "production",
});

/** A path on the customer site (first web origin). */
const webUrl = (path: string): string => new URL(path, env.WEB_ORIGINS[0]).toString();

function loginErrorUrl(error: GoogleLoginError, next: string): string {
  const params = new URLSearchParams({ oauth_error: error });
  if (next !== "/") params.set("next", next);
  return webUrl(`/login?${params.toString()}`);
}

/** `GET /api/auth/google?next=` — remembers state + PKCE verifier + next in a short-lived cookie, then off to Google. */
export function googleStart(_req: Request, res: Response) {
  const { next } = res.locals.query as { next?: string };
  const target = safeNextPath(next);
  const config = googleConfig();
  if (!config) {
    res.redirect(303, loginErrorUrl("unavailable", target));
    return;
  }
  const state = randomUrlToken();
  const verifier = randomUrlToken();
  const value = JSON.stringify({ state, verifier, next: target });
  res.cookie(GOOGLE_COOKIE, value, { ...googleCookieOptions(), maxAge: GOOGLE_COOKIE_TTL_MS });
  res.redirect(303, googleAuthUrl(config, state, verifier));
}

const googleCookieSchema = z.object({ state: z.string(), verifier: z.string(), next: z.string() });

function readGoogleCookie(req: Request): z.output<typeof googleCookieSchema> | null {
  const raw = readCookie(req, GOOGLE_COOKIE);
  if (!raw) return null;
  try {
    const parsed = googleCookieSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

const sameString = (a: string, b: string): boolean => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** `GET /api/auth/google/callback` — checks state, exchanges the code, signs the customer in, back to the site. */
export async function googleCallback(req: Request, res: Response) {
  const query = res.locals.query as GoogleCallbackQuery;
  const saved = readGoogleCookie(req);
  res.clearCookie(GOOGLE_COOKIE, googleCookieOptions());
  const next = safeNextPath(saved?.next);
  const config = googleConfig();
  if (!config) {
    res.redirect(303, loginErrorUrl("unavailable", next));
    return;
  }
  // No cookie / state mismatch = not a flow this browser started (or it expired); `error` = the user cancelled.
  if (!saved || !query.state || !sameString(query.state, saved.state) || query.error || !query.code) {
    res.redirect(303, loginErrorUrl("failed", next));
    return;
  }
  try {
    const identity = await exchangeGoogleCode(config, query.code, saved.verifier);
    const { token } = await authService.googleSignIn(identity, sessionMeta(req));
    setSessionCookie(res, "WEB", token, SESSION_TTL_MS.WEB);
    res.redirect(303, webUrl(next));
  } catch (err) {
    if (err instanceof AppError && err.status === 403) {
      res.redirect(303, loginErrorUrl("not_allowed", next));
      return;
    }
    if (err instanceof GoogleAuthError) {
      console.warn(`[google-login] ${err.message}`);
      res.redirect(303, loginErrorUrl("failed", next));
      return;
    }
    throw err;
  }
}

// Always 204: the response must not reveal whether the email has an account.
export async function forgotPassword(req: Body<ForgotPasswordData>, res: Response) {
  await passwordResetService.requestPasswordReset(req.body);
  noContent(res);
}

export async function resetPassword(req: Body<ResetPasswordInput>, res: Response) {
  await passwordResetService.resetPassword(req.body);
  noContent(res);
}
