import type { ImageUploadQuery, UploadedImage } from "@booking/shared";
import type { Request, Response } from "express";
import { ok } from "../lib/http";
import * as uploadService from "../services/upload.service";

export async function uploadImage(req: Request, res: Response) {
  const { folder }: ImageUploadQuery = res.locals.query;
  const stored = await uploadService.saveImage(req.body, req.get("content-type"), folder);
  // Local storage answers with a path on this API (/uploads/…); remote storage with its own absolute URL
  const url = stored.startsWith("/") ? `${req.protocol}://${req.get("host")}${stored}` : stored;
  const data: UploadedImage = { url };
  ok(res, data, 201);
}
