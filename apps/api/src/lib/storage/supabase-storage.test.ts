import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError } from "../app-error";
import { SupabaseStorage } from "./supabase-storage";

// Offline: a fake fetch records the request instead of calling Supabase.
type Call = { url: string; init: RequestInit };

function storageWith(respond: () => Promise<Response>) {
  const calls: Call[] = [];
  const storage = new SupabaseStorage(
    { url: "https://abcd.supabase.co/", secretKey: "sb_secret_test", bucket: "images-dev" },
    async (url, init) => {
      calls.push({ url, init });
      return respond();
    },
  );
  return { storage, calls };
}

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

test("supabase save uploads to the bucket and returns the public URL", async () => {
  const { storage, calls } = storageWith(async () => new Response("{}", { status: 200 }));
  const url = await storage.save("hotels/abc.png", PNG, "image/png");

  // The feature folder stays a folder: its "/" is not percent-encoded
  assert.equal(url, "https://abcd.supabase.co/storage/v1/object/public/images-dev/hotels/abc.png");
  assert.equal(calls.length, 1);
  const [call] = calls;
  assert.equal(call?.url, "https://abcd.supabase.co/storage/v1/object/images-dev/hotels/abc.png");
  assert.equal(call?.init.method, "POST");
  const headers = new Headers(call?.init.headers);
  assert.equal(headers.get("authorization"), "Bearer sb_secret_test");
  assert.equal(headers.get("apikey"), "sb_secret_test");
  assert.equal(headers.get("content-type"), "image/png");
  assert.equal(headers.get("x-upsert"), "false");
  assert.deepEqual(Buffer.from(call?.init.body as Uint8Array), PNG);
});

test("supabase save turns an error status or a network failure into a 502", async (t) => {
  t.mock.method(console, "error", () => {});
  for (const respond of [
    async () => new Response('{"error":"Unauthorized"}', { status: 403 }),
    async () => Promise.reject(new TypeError("fetch failed")),
  ]) {
    const { storage } = storageWith(respond);
    await assert.rejects(
      storage.save("abc.png", PNG, "image/png"),
      (err) => err instanceof AppError && err.status === 502 && err.code === "INTERNAL",
    );
  }
});
