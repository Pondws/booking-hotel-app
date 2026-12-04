import { randomUUID } from "node:crypto";
import { IMAGE_UPLOAD_TYPES, type ImageFolder, type ImageUploadType } from "@booking/shared";
import { AppError } from "../lib/app-error";
import { getImageStorage } from "../lib/storage";

const FORMATS: Record<ImageUploadType, { ext: string; matches: (b: Buffer) => boolean }> = {
  "image/jpeg": { ext: ".jpg", matches: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/png": {
    ext: ".png",
    matches: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  "image/webp": {
    ext: ".webp",
    matches: (b) => b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP",
  },
};

function isImageUploadType(value: string): value is ImageUploadType {
  return (IMAGE_UPLOAD_TYPES as readonly string[]).includes(value);
}

function invalid(message: string): AppError {
  return new AppError(400, "VALIDATION_FAILED", message);
}

/**
 * Stores an uploaded image as `<folder>/<random name>` (see `STORAGE_PROVIDER`) and returns where it is served:
 * an absolute URL, or a path on this API starting with `/`.
 * The bytes must match the declared type, so a renamed HTML/SVG file can't be stored as an image.
 */
export async function saveImage(
  body: unknown,
  contentType: string | undefined,
  folder: ImageFolder,
): Promise<string> {
  const type = contentType?.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!isImageUploadType(type)) throw invalid("Upload a JPEG, PNG or WebP image");
  if (!Buffer.isBuffer(body) || body.length === 0) throw invalid("The file is empty");
  const format = FORMATS[type];
  if (!format.matches(body)) throw invalid("The file isn't a valid image of that type");

  return getImageStorage().save(`${folder}/${randomUUID()}${format.ext}`, body, type);
}

/**
 * Hotel and room type images must be files uploaded into our storage (`POST /api/admin/uploads/images`), not
 * links to other sites. `current` = the URLs the row already has: those stay accepted, so an image saved
 * before this rule doesn't block editing the rest of the form.
 */
export function assertStoredImages(urls: string[], current: string[] = []): void {
  const storage = getImageStorage();
  const kept = new Set(current);
  if (urls.some((url) => !kept.has(url) && storage.keyOf(url) === null)) {
    throw invalid("Images must be uploaded, not linked");
  }
}
