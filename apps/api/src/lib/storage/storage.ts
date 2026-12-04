/** The only seam between upload.service and where image bytes live (local disk in dev, Supabase Storage when deployed). */
export interface ImageStorage {
  readonly name: "local" | "supabase";
  /**
   * Stores `body` under `key` (`<folder>/<fresh random file name>` — never overwritten) and returns where it is served:
   * an absolute URL, or a path on this API starting with `/` (the controller adds the API's origin).
   */
  save(key: string, body: Buffer, contentType: string): Promise<string>;
}
