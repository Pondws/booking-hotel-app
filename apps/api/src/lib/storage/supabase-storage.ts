import { z } from "zod";
import { AppError } from "../app-error";
import { decodeKey, type ImageStorage, type StoredObject } from "./storage";

export type SupabaseStorageConfig = {
  /** Project URL, e.g. https://abcd.supabase.co */
  url: string;
  /** Secret (service_role) key — server only; bypasses Storage RLS so the bucket needs no insert policy. */
  secretKey: string;
  /**
   * A *public* bucket (`images` — the same name in every environment; each environment has its own Supabase project):
   * images are read straight from Supabase's CDN, never through this API.
   */
  bucket: string;
};

/** Upload responses are fetched only to read the status; tests pass a fake. */
type Fetch = (input: string, init: RequestInit) => Promise<Response>;

// Keys are random UUID names, so a stored image never changes: let browsers and the CDN keep it.
const ONE_YEAR_SECONDS = 31_536_000;

/** Supabase Storage over its REST API (plain fetch — no SDK dependency). */
export class SupabaseStorage implements ImageStorage {
  readonly name = "supabase";
  private readonly base: string;

  constructor(
    private readonly config: SupabaseStorageConfig,
    private readonly fetchImpl: Fetch = fetch,
  ) {
    this.base = config.url.replace(/\/+$/, "");
  }

  async save(key: string, body: Buffer, contentType: string): Promise<string> {
    // Encode each segment but keep the `/`s between them: they are folders in the bucket
    const objectPath = [this.config.bucket, ...key.split("/")].map(encodeURIComponent).join("/");
    let res: Response;
    try {
      res = await this.fetchImpl(`${this.base}/storage/v1/object/${objectPath}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.config.secretKey}`,
          apikey: this.config.secretKey,
          "Content-Type": contentType,
          "Cache-Control": `max-age=${ONE_YEAR_SECONDS}`,
          "x-upsert": "false",
        },
        body: new Uint8Array(body),
      });
    } catch (err) {
      throw storageFailed(err instanceof Error ? err.message : "network error");
    }
    if (!res.ok) throw storageFailed(`HTTP ${res.status}`);
    return `${this.base}/storage/v1/object/public/${objectPath}`;
  }

  async list(): Promise<StoredObject[]> {
    const objects: StoredObject[] = [];
    // Supabase lists one folder level per call: walk the folders breadth-first
    const prefixes = [""];
    for (let prefix = prefixes.shift(); prefix !== undefined; prefix = prefixes.shift()) {
      for (let offset = 0; ; offset += LIST_PAGE_SIZE) {
        const page = listPageSchema.parse(
          await this.call("list", `/storage/v1/object/list/${encodeURIComponent(this.config.bucket)}`, {
            prefix,
            limit: LIST_PAGE_SIZE,
            offset,
            sortBy: { column: "name", order: "asc" },
          }),
        );
        for (const item of page) {
          const key = prefix ? `${prefix}/${item.name}` : item.name;
          // A folder has no id; Supabase's ".emptyFolderPlaceholder" marks an empty one
          if (item.id === null) prefixes.push(key);
          else if (item.name !== ".emptyFolderPlaceholder") {
            objects.push({ key, createdAt: new Date(item.created_at ?? 0) });
          }
        }
        if (page.length < LIST_PAGE_SIZE) break;
      }
    }
    return objects;
  }

  async remove(keys: string[]): Promise<void> {
    for (let i = 0; i < keys.length; i += REMOVE_BATCH_SIZE) {
      await this.call("delete", `/storage/v1/object/${encodeURIComponent(this.config.bucket)}`, {
        prefixes: keys.slice(i, i + REMOVE_BATCH_SIZE),
      });
    }
  }

  keyOf(url: string): string | null {
    let pathname: string;
    try {
      pathname = new URL(url).pathname;
    } catch {
      return null;
    }
    const prefix = `/storage/v1/object/public/${encodeURIComponent(this.config.bucket)}/`;
    return pathname.startsWith(prefix) ? decodeKey(pathname.slice(prefix.length)) : null;
  }

  /** A JSON call for the cleanup job; failures throw with the reason only (never the keys or the response body). */
  private async call(op: "list" | "delete", path: string, body: unknown): Promise<unknown> {
    let res: Response;
    try {
      res = await this.fetchImpl(`${this.base}${path}`, {
        method: op === "list" ? "POST" : "DELETE",
        headers: {
          Authorization: `Bearer ${this.config.secretKey}`,
          apikey: this.config.secretKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
    } catch (err) {
      throw new Error(`Supabase ${op} failed: ${err instanceof Error ? err.message : "network error"}`);
    }
    if (!res.ok) throw new Error(`Supabase ${op} failed: HTTP ${res.status}`);
    return res.json();
  }
}

const LIST_PAGE_SIZE = 1000;
const REMOVE_BATCH_SIZE = 100;

const listPageSchema = z.array(
  z.object({ name: z.string(), id: z.string().nullable(), created_at: z.string().nullish() }),
);

/** Logged with the reason only (never the key or the response body); the client gets a generic 502. */
function storageFailed(reason: string): AppError {
  console.error(`[storage] Supabase upload failed: ${reason}`);
  return new AppError(502, "INTERNAL", "Couldn't store the image, try again");
}
