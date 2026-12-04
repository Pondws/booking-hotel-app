import { mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { decodeKey, type ImageStorage, type StoredObject } from "./storage";

const URL_PREFIX = "/uploads/";

/** Writes into `dir`, which app.ts serves at `/uploads/*`. Fine for one machine; files live and die with its disk. */
export class LocalStorage implements ImageStorage {
  readonly name = "local";

  constructor(private readonly dir: string) {}

  async save(key: string, body: Buffer): Promise<string> {
    const file = path.join(this.dir, key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, body, { flag: "wx" });
    return `${URL_PREFIX}${key}`;
  }

  async list(): Promise<StoredObject[]> {
    let entries;
    try {
      entries = await readdir(this.dir, { recursive: true, withFileTypes: true });
    } catch (err) {
      if (isNotFound(err)) return [];
      throw err;
    }
    const objects: StoredObject[] = [];
    for (const entry of entries) {
      // Skip folders and dotfiles (e.g. .gitkeep)
      if (!entry.isFile() || entry.name.startsWith(".")) continue;
      const file = path.join(entry.parentPath, entry.name);
      const { mtime } = await stat(file);
      objects.push({ key: path.relative(this.dir, file).split(path.sep).join("/"), createdAt: mtime });
    }
    return objects;
  }

  async remove(keys: string[]): Promise<void> {
    for (const key of keys) {
      const file = path.resolve(this.dir, key);
      // Never outside the upload dir, whatever the key says
      if (!file.startsWith(path.resolve(this.dir) + path.sep)) continue;
      await rm(file, { force: true });
    }
  }

  keyOf(url: string): string | null {
    let pathname: string;
    try {
      // A relative "/uploads/…" works too: the base only fills in a host
      pathname = new URL(url, "http://localhost").pathname;
    } catch {
      return null;
    }
    return pathname.startsWith(URL_PREFIX) ? decodeKey(pathname.slice(URL_PREFIX.length)) : null;
  }
}

function isNotFound(err: unknown): boolean {
  return err instanceof Error && "code" in err && err.code === "ENOENT";
}
