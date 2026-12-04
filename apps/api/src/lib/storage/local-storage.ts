import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ImageStorage } from "./storage";

/** Writes into `dir`, which app.ts serves at `/uploads/*`. Fine for one machine; files live and die with its disk. */
export class LocalStorage implements ImageStorage {
  readonly name = "local";

  constructor(private readonly dir: string) {}

  async save(key: string, body: Buffer): Promise<string> {
    const file = path.join(this.dir, key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, body, { flag: "wx" });
    return `/uploads/${key}`;
  }
}
