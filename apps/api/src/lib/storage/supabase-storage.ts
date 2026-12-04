import { AppError } from "../app-error";
import type { ImageStorage } from "./storage";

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
}

/** Logged with the reason only (never the key or the response body); the client gets a generic 502. */
function storageFailed(reason: string): AppError {
  console.error(`[storage] Supabase upload failed: ${reason}`);
  return new AppError(502, "INTERNAL", "Couldn't store the image, try again");
}
