import { type ImageFolder, uploadedImageSchema } from "@booking/shared";
import { request } from "@/lib/api";

/** Sends the raw file into the feature's folder; the API checks type + size and returns its public URL. */
export function uploadImage(file: File, folder: ImageFolder) {
  return request(uploadedImageSchema, {
    method: "POST",
    url: "/api/admin/uploads/images",
    params: { folder },
    data: file,
    headers: { "Content-Type": file.type },
    timeout: 60_000,
  });
}
