import { env } from "../../env";
import { LocalStorage } from "./local-storage";
import type { ImageStorage } from "./storage";
import { SupabaseStorage } from "./supabase-storage";

export type { ImageStorage, StoredObject } from "./storage";

let storage: ImageStorage | undefined;

/** The process-wide storage chosen by `STORAGE_PROVIDER` (env validation guarantees the Supabase settings). */
export function getImageStorage(): ImageStorage {
  if (!storage) {
    storage =
      env.STORAGE_PROVIDER === "supabase"
        ? new SupabaseStorage({
            url: env.SUPABASE_URL ?? "",
            secretKey: env.SUPABASE_SECRET_KEY ?? "",
            bucket: env.SUPABASE_STORAGE_BUCKET,
          })
        : new LocalStorage(env.UPLOAD_DIR);
  }
  return storage;
}
