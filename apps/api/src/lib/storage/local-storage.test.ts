import assert from "node:assert/strict";
import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { LocalStorage } from "./local-storage";

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
let dir = "";

before(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "local-storage-test-"));
});
after(async () => {
  await rm(dir, { recursive: true, force: true });
});

test("local list walks the folders and skips dotfiles", async () => {
  const storage = new LocalStorage(path.join(dir, "list"));
  assert.deepEqual(await storage.list(), [], "a missing dir lists as empty");

  await storage.save("hotels/a.png", PNG);
  await storage.save("room-types/b.png", PNG);
  await storage.save("legacy.png", PNG);
  await writeFile(path.join(dir, "list", ".gitkeep"), "");

  const keys = (await storage.list()).map((o) => o.key).sort();
  assert.deepEqual(keys, ["hotels/a.png", "legacy.png", "room-types/b.png"]);
  for (const o of await storage.list()) assert.ok(o.createdAt instanceof Date);
});

test("local remove deletes the files, ignores missing ones and never leaves the dir", async () => {
  const root = path.join(dir, "remove");
  const storage = new LocalStorage(root);
  await storage.save("hotels/a.png", PNG);
  await storage.save("hotels/keep.png", PNG);
  const outside = path.join(dir, "outside.png");
  await writeFile(outside, PNG);

  await storage.remove(["hotels/a.png", "hotels/gone.png", "../outside.png"]);

  assert.deepEqual((await storage.list()).map((o) => o.key), ["hotels/keep.png"]);
  assert.ok(await stat(outside), "a key pointing outside the dir is ignored");
});

test("local keyOf reads the /uploads/ path of any origin", () => {
  const storage = new LocalStorage(dir);
  assert.equal(storage.keyOf("http://localhost:8000/uploads/hotels/a.png"), "hotels/a.png");
  assert.equal(storage.keyOf("https://api.example.com/uploads/legacy.png"), "legacy.png");
  assert.equal(storage.keyOf("/uploads/hotels/a%20b.png"), "hotels/a b.png");
  assert.equal(storage.keyOf("https://picsum.photos/seed/x/800/600"), null);
  assert.equal(storage.keyOf("http://localhost:8000/uploads/"), null);
});
