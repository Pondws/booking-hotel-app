import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ImageStorage } from "./storage";

/** Writes into `dir`, which app.ts serves at `/uploads/*`. Fine for one machine; files live and die with its disk. */
export class LocalStorage implements ImageStorage {
  readonly name = "local";

  constructor(private readonly dir: string) {}

  async save(key: string, body: Buffer): Promise<string> {
    await mkdir(this.dir, { recursive: true });
    await writeFile(path.join(this.dir, key), body, { flag: "wx" });
    return `/uploads/${key}`;
  }
}
