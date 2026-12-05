import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, mock, test } from "node:test";
import request from "supertest";
import { app } from "../app";
import { env } from "../env";
import { prisma } from "../lib/prisma";

const RUN = Date.now();
let n = 0;
const testEmail = () => `google-test+${RUN}-${++n}@test.local`;
const testSub = () => `google-test-${RUN}-${++n}`;
// Generated per run: no password-looking literals in the repo (secret scanners flag them)
const testPassword = () => randomBytes(12).toString("base64url");
const createdEmails: string[] = [];

after(async () => {
  await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
  await prisma.$disconnect();
});

function setCookies(res: request.Response): string[] {
  const raw: unknown = res.headers["set-cookie"];
  if (Array.isArray(raw)) return raw.filter((c): c is string => typeof c === "string");
  return typeof raw === "string" ? [raw] : [];
}

function cookiePair(res: request.Response, name: string): string | undefined {
  const header = setCookies(res).find((c) => c.startsWith(`${name}=`));
  const pair = header?.split(";")[0];
  return pair && pair !== `${name}=` ? pair : undefined;
}

function location(res: request.Response): URL {
  const value: unknown = res.headers.location;
  assert.equal(typeof value, "string");
  return new URL(value as string);
}

function idToken(claims: Record<string, unknown>): string {
  const part = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
  return `${part({ alg: "RS256" })}.${part(claims)}.signature`;
}

function claimsFor(email: string, sub: string, extra: Record<string, unknown> = {}) {
  return {
    iss: "https://accounts.google.com",
    aud: env.GOOGLE_CLIENT_ID,
    exp: Math.floor(Date.now() / 1000) + 3600,
    sub,
    email,
    email_verified: true,
    name: "Google Tester",
    ...extra,
  };
}

/** Starts the flow, then calls back as Google would, with the token endpoint answering `claims`. */
async function signInWithGoogle(claims: Record<string, unknown>, next = "/hotels") {
  const start = await request(app).get("/api/auth/google").query({ next });
  const flowCookie = cookiePair(start, "g_oauth");
  assert.ok(flowCookie);
  const state = location(start).searchParams.get("state");
  assert.ok(state);

  const fetchMock = mock.method(globalThis, "fetch", async () =>
    Response.json({ id_token: idToken(claims), access_token: "x" }),
  );
  try {
    return await request(app)
      .get("/api/auth/google/callback")
      .query({ code: "auth-code", state })
      .set("Cookie", flowCookie);
  } finally {
    fetchMock.mock.restore();
  }
}

test("GET /api/auth/google redirects to Google with state + PKCE and remembers them in a cookie", async () => {
  const res = await request(app).get("/api/auth/google").query({ next: "//evil.example" });
  assert.equal(res.status, 303);
  const url = location(res);
  assert.equal(url.origin, "https://accounts.google.com");
  assert.equal(url.searchParams.get("client_id"), env.GOOGLE_CLIENT_ID);
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.ok(url.searchParams.get("state"));
  const header = setCookies(res).find((c) => c.startsWith("g_oauth="));
  assert.ok(header);
  assert.match(header, /HttpOnly/i);
  assert.match(header, /Path=\/api\/auth\/google/);
  // An unsafe next is stored as "/"
  assert.ok(decodeURIComponent(header).includes('"next":"/"'));
});

test("callback without the flow cookie or with a different state is refused", async () => {
  const none = await request(app).get("/api/auth/google/callback").query({ code: "c", state: "s" });
  assert.equal(none.status, 303);
  assert.equal(location(none).pathname, "/login");
  assert.equal(location(none).searchParams.get("oauth_error"), "failed");
  assert.equal(cookiePair(none, "sid"), undefined);

  const start = await request(app).get("/api/auth/google");
  const flowCookie = cookiePair(start, "g_oauth");
  assert.ok(flowCookie);
  const wrong = await request(app)
    .get("/api/auth/google/callback")
    .query({ code: "c", state: "not-the-state" })
    .set("Cookie", flowCookie);
  assert.equal(location(wrong).searchParams.get("oauth_error"), "failed");
  assert.equal(cookiePair(wrong, "sid"), undefined);
});

test("first Google sign-in creates a customer without a password and signs them in", async () => {
  const email = testEmail();
  createdEmails.push(email);
  const sub = testSub();
  const res = await signInWithGoogle(claimsFor(email, sub), "/hotels?city=x");
  assert.equal(res.status, 303);
  const url = location(res);
  assert.equal(url.origin, new URL(env.WEB_ORIGINS[0]).origin);
  assert.equal(url.pathname + url.search, "/hotels?city=x");
  const sid = cookiePair(res, "sid");
  assert.ok(sid);

  const me = await request(app).get("/api/auth/me").set("Cookie", sid);
  assert.equal(me.status, 200);
  assert.equal(me.body.data.email, email);
  assert.equal(me.body.data.role, "CUSTOMER");
  assert.equal(me.body.data.googleId, undefined);

  const user = await prisma.user.findUniqueOrThrow({ where: { email }, omit: { passwordHash: false } });
  assert.equal(user.googleId, sub);
  assert.equal(user.passwordHash, null);

  // No password yet: password login fails, change-password says so
  const guess = testPassword();
  const login = await request(app).post("/api/auth/login").send({ email, password: guess });
  assert.equal(login.status, 401);
  const change = await request(app)
    .post("/api/auth/me/password")
    .set("Cookie", sid)
    .send({ currentPassword: guess, newPassword: testPassword() });
  assert.equal(change.status, 400);

  // Signing in again finds the same user by googleId
  const again = await signInWithGoogle(claimsFor(email, sub));
  assert.ok(cookiePair(again, "sid"));
  assert.equal(await prisma.user.count({ where: { email } }), 1);
});

test("a verified Google email links to the existing password customer", async () => {
  const email = testEmail();
  createdEmails.push(email);
  const password = testPassword();
  const registered = await request(app)
    .post("/api/auth/register")
    .send({ email, password, name: "Has Password" });
  assert.equal(registered.status, 201);

  const sub = testSub();
  const res = await signInWithGoogle(claimsFor(email.toUpperCase(), sub));
  assert.ok(cookiePair(res, "sid"));
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  assert.equal(user.id, registered.body.data.id);
  assert.equal(user.googleId, sub);
  assert.equal(user.name, "Has Password");

  // Password login still works
  const login = await request(app).post("/api/auth/login").send({ email, password });
  assert.equal(login.status, 200);

  // A different Google account with the same email is not linked over it
  const other = await signInWithGoogle(claimsFor(email, testSub()));
  assert.equal(location(other).searchParams.get("oauth_error"), "not_allowed");
  assert.equal(cookiePair(other, "sid"), undefined);
});

test("staff accounts and unverified Google emails can't sign in with Google", async () => {
  const staffEmail = testEmail();
  createdEmails.push(staffEmail);
  await prisma.user.create({ data: { email: staffEmail, name: "Staff", passwordHash: testPassword(), role: "STAFF" } });
  const staff = await signInWithGoogle(claimsFor(staffEmail, testSub()));
  assert.equal(location(staff).searchParams.get("oauth_error"), "not_allowed");
  assert.equal(cookiePair(staff, "sid"), undefined);
  const staffRow = await prisma.user.findUniqueOrThrow({ where: { email: staffEmail } });
  assert.equal(staffRow.googleId, null);

  const email = testEmail();
  createdEmails.push(email);
  const unverified = await signInWithGoogle(claimsFor(email, testSub(), { email_verified: false }));
  assert.equal(location(unverified).searchParams.get("oauth_error"), "failed");
  assert.equal(await prisma.user.count({ where: { email } }), 0);

  const wrongAudience = await signInWithGoogle(claimsFor(email, testSub(), { aud: "someone-else" }));
  assert.equal(location(wrongAudience).searchParams.get("oauth_error"), "failed");
  assert.equal(await prisma.user.count({ where: { email } }), 0);
});
