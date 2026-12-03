import assert from "node:assert/strict";
import { describe, test } from "node:test";
import express from "express";
import request from "supertest";
import { app } from "../app";
import { errorHandler } from "./error-handler";
import { createApiLimiter } from "./rate-limit";
import { requestLogger } from "./request-logger";
import { securityHeaders } from "./security-headers";

describe("app-level HTTP hardening", () => {
  test("API responses carry security headers + a request id, and no X-Powered-By", async () => {
    const res = await request(app).get("/api/health");
    assert.equal(res.headers["x-content-type-options"], "nosniff");
    assert.equal(res.headers["x-frame-options"], "DENY");
    assert.equal(res.headers["referrer-policy"], "no-referrer");
    assert.equal(res.headers["content-security-policy"], "default-src 'none'; frame-ancestors 'none'");
    assert.equal(res.headers["x-powered-by"], undefined);
    // Not production → no HSTS (it would stick to http://localhost).
    assert.equal(res.headers["strict-transport-security"], undefined);
    assert.match(String(res.headers["x-request-id"]), /^[0-9a-f-]{36}$/);
  });

  test("each request gets its own id, also on 404s", async () => {
    const [a, b] = [await request(app).get("/api/nope"), await request(app).get("/api/nope")];
    assert.equal(a.status, 404);
    assert.ok(a.headers["x-request-id"]);
    assert.notEqual(a.headers["x-request-id"], b.headers["x-request-id"]);
  });

  test("a JSON body over the limit → 413 in the error envelope", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send(JSON.stringify({ email: "a@b.co", password: "x".repeat(200_000) }));
    assert.equal(res.status, 413);
    assert.equal(res.body.error.code, "VALIDATION_FAILED");
  });
});

describe("middleware units", () => {
  test("securityHeaders adds HSTS only when asked", async () => {
    const withHsts = express().use(securityHeaders({ hsts: true }), (_req, res) => void res.end());
    const res = await request(withHsts).get("/");
    assert.equal(res.headers["strict-transport-security"], "max-age=15552000; includeSubDomains");
  });

  test("requestLogger logs method, path without query, status and id", async (t) => {
    const log = t.mock.method(console, "log", () => {});
    const logged = express().use(requestLogger({ log: true }), (_req, res) => void res.status(201).end());
    const res = await request(logged).get("/things?token=secret");
    assert.equal(log.mock.callCount(), 1);
    const line = String(log.mock.calls[0]!.arguments[0]);
    assert.match(line, /^GET \/things 201 [\d.]+ms id=/);
    assert.ok(line.endsWith(String(res.headers["x-request-id"])));
    assert.ok(!line.includes("secret"));
  });

  test("api limiter: over the limit → 429 RATE_LIMITED", async () => {
    const limited = express();
    limited.get("/x", createApiLimiter({ limit: 2, windowMs: 60_000 }), (_req, res) => void res.status(204).end());
    limited.use(errorHandler);
    assert.equal((await request(limited).get("/x")).status, 204);
    assert.equal((await request(limited).get("/x")).status, 204);
    const third = await request(limited).get("/x");
    assert.equal(third.status, 429);
    assert.deepEqual(third.body, { error: { code: "RATE_LIMITED", message: "Too many requests, try again later" } });
  });
});
