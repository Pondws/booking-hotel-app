/** A stored file, as the cleanup job sees it. */
export type StoredObject = { key: string; createdAt: Date };

/** The only seam between upload.service and where image bytes live (local disk in dev, Supabase Storage when deployed). */
export interface ImageStorage {
  readonly name: "local" | "supabase";
  /**
   * Stores `body` under `key` (`<folder>/<fresh random file name>` — never overwritten) and returns where it is served:
   * an absolute URL, or a path on this API starting with `/` (the controller adds the API's origin).
   */
  save(key: string, body: Buffer, contentType: string): Promise<string>;
  /** Every stored file, folders included (recursive). */
  list(): Promise<StoredObject[]>;
  /** Deletes the files; a key that is already gone is not an error. */
  remove(keys: string[]): Promise<void>;
  /**
   * The key a saved URL points at, or null when the URL isn't one of this storage's files. Matches on the path
   * only (not the host), so a URL saved under another API origin or project domain still counts as in use.
   */
  keyOf(url: string): string | null;
}

/** `a%20b/c.png` → `a b/c.png`, or null when a segment is malformed. */
export function decodeKey(encoded: string): string | null {
  try {
    const key = encoded.split("/").map(decodeURIComponent).join("/");
    return key.length > 0 ? key : null;
  } catch {
    return null;
  }
}
