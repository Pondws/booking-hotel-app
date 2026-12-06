import type { RequestHandler } from "express";
import { AppError } from "../lib/app-error";
import { canAccessHotel, isArchivedHotel } from "../services/hotel-access.service";

/**
 * Checks the signed-in user may act on the hotel in `req.params[param]`. An archived hotel (deleted, kept
 * only for guests' booking history) is 404 for everyone — nothing under it can be read or changed.
 */
export const requireHotelAccess =
  (param = "hotelId"): RequestHandler =>
  async (req, _res, next) => {
    if (!req.auth) {
      next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
      return;
    }
    const hotelId = req.params[param];
    if (typeof hotelId !== "string" || !(await canAccessHotel(req.auth.user, hotelId))) {
      next(new AppError(403, "FORBIDDEN", "No access to this hotel"));
      return;
    }
    if (await isArchivedHotel(hotelId)) {
      next(new AppError(404, "NOT_FOUND", "Hotel not found"));
      return;
    }
    next();
  };
