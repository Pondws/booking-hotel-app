import express, { Router } from "express";
import { IMAGE_UPLOAD_MAX_BYTES, IMAGE_UPLOAD_TYPES, imageUploadQuerySchema } from "@booking/shared";
import { uploadImage } from "../../controllers/upload.controller";
import { validate } from "../../middleware/validate";

export const adminUploadsRouter = Router();

// Body = the raw file (one file per request; the client sends several requests for a multi-select).
// Other Content-Types skip the parser and are rejected by the service. Too large → 413.
// `?folder=` (hotels | room-types) = the feature folder the file is stored under.
adminUploadsRouter.post(
  "/images",
  validate({ query: imageUploadQuerySchema }),
  express.raw({ type: [...IMAGE_UPLOAD_TYPES], limit: IMAGE_UPLOAD_MAX_BYTES }),
  uploadImage,
);
