import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError } from "../app-error";
import { SupabaseStorage } from "./supabase-storage";

// Offline: a fake fetch records the request instead of calling Supabase.
type Call = { url: string; init: RequestInit };

function storageWith(respond: (call: Call) => Promise<Response>) {
  const calls: Call[] = [];
  const storage = new SupabaseStorage(
    { url: "https://abcd.supabase.co/", secretKey: "sb_secret_test", bucket: "images" },
    async (url, init) => {
      const call = { url, init };
      calls.push(call);
      return respond(call);
    },
  );
  return { storage, calls };
}

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
const bodyOf = (call: Call | undefined): unknown => JSON.parse(String(call?.init.body));

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

test("supabase save uploads to the bucket and returns the public URL", async () => {
  const { storage, calls } = storageWith(async () => new Response("{}", { status: 200 }));
  const url = await storage.save("hotels/abc.png", PNG, "image/png");

  // The feature folder stays a folder: its "/" is not percent-encoded
  assert.equal(url, "https://abcd.supabase.co/storage/v1/object/public/images/hotels/abc.png");
  assert.equal(calls.length, 1);
  const [call] = calls;
  assert.equal(call?.url, "https://abcd.supabase.co/storage/v1/object/images/hotels/abc.png");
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

test("supabase list walks every folder and page", async () => {
  const file = (name: string, created_at: string) => ({ name, id: `id-${name}`, created_at });
  const folder = (name: string) => ({ name, id: null, created_at: null });
  const bigPage = Array.from({ length: 1000 }, (_, i) => file(`p${i}.png`, "2026-12-01T00:00:00Z"));
  const { storage, calls } = storageWith(async (call) => {
    const { prefix, offset } = bodyOf(call) as { prefix: string; offset: number };
    if (prefix === "") return json([folder("hotels"), folder("room-types"), file("legacy.png", "2026-11-01T00:00:00Z")]);
    if (prefix === "hotels") return json(offset === 0 ? bigPage : [file("last.png", "2026-12-02T00:00:00Z")]);
    return json([file(".emptyFolderPlaceholder", "2026-12-01T00:00:00Z")]);
  });

  const objects = await storage.list();

  assert.equal(objects.length, 1002);
  assert.deepEqual(
    objects.find((o) => o.key === "legacy.png"),
    { key: "legacy.png", createdAt: new Date("2026-11-01T00:00:00Z") },
  );
  assert.ok(objects.some((o) => o.key === "hotels/last.png"));
  assert.ok(!objects.some((o) => o.key.startsWith("room-types/")), "the placeholder isn't a file");
  assert.equal(calls[0]?.url, "https://abcd.supabase.co/storage/v1/object/list/images");
  assert.equal(calls[0]?.init.method, "POST");
  assert.equal(new Headers(calls[0]?.init.headers).get("authorization"), "Bearer sb_secret_test");
  assert.deepEqual(
    calls.map((c) => {
      const { prefix, offset } = bodyOf(c) as { prefix: string; offset: number };
      return [prefix, offset];
    }),
    [["", 0], ["hotels", 0], ["hotels", 1000], ["room-types", 0]],
  );
});

test("supabase remove deletes in batches of 100", async () => {
  const { storage, calls } = storageWith(async () => json([]));
  const keys = Array.from({ length: 150 }, (_, i) => `hotels/${i}.png`);

  await storage.remove(keys);

  assert.equal(calls.length, 2);
  assert.equal(calls[0]?.url, "https://abcd.supabase.co/storage/v1/object/images");
  assert.equal(calls[0]?.init.method, "DELETE");
  assert.deepEqual(bodyOf(calls[0]), { prefixes: keys.slice(0, 100) });
  assert.deepEqual(bodyOf(calls[1]), { prefixes: keys.slice(100) });
});

test("supabase list / remove throw on an error status", async () => {
  const { storage } = storageWith(async () => new Response("{}", { status: 500 }));
  await assert.rejects(storage.list(), /Supabase list failed: HTTP 500/);
  await assert.rejects(storage.remove(["a.png"]), /Supabase delete failed: HTTP 500/);
});

test("supabase keyOf reads the public path of this bucket on any host", () => {
  const { storage } = storageWith(async () => json([]));
  assert.equal(storage.keyOf("https://abcd.supabase.co/storage/v1/object/public/images/hotels/a.png"), "hotels/a.png");
  assert.equal(storage.keyOf("https://cdn.example.com/storage/v1/object/public/images/legacy.png"), "legacy.png");
  assert.equal(storage.keyOf("https://abcd.supabase.co/storage/v1/object/public/other/hotels/a.png"), null);
  assert.equal(storage.keyOf("http://localhost:8000/uploads/hotels/a.png"), null);
  assert.equal(storage.keyOf("not a url"), null);
});
