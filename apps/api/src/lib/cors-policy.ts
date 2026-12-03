import cors from "cors";
import type { RequestHandler } from "express";

export type CorsOrigins = { web: readonly string[]; admin: readonly string[] };

/** True when `path` is `prefix` itself or a sub-path of it (segment-aware). */
function isUnder(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`);
}

/**
 * Browser origins allowed to make credentialed requests to `path`.
 * - admin API + admin auth → web-admin only, so script on the customer site can never
 *   read admin responses with a staff member's `admin_sid`
 * - customer auth and every customer-private resource (bookings, wishlists, rewards) → web only, so script on
 *   the back-office can never read a customer's data with their `sid`
 * - everything else (public catalog, health) → both apps
 */
const WEB_ONLY_PREFIXES = ["/api/auth", "/api/bookings", "/api/wishlists", "/api/rewards"] as const;

export function allowedOriginsFor(path: string, origins: CorsOrigins): string[] {
  if (isUnder(path, "/api/admin") || isUnder(path, "/api/auth/admin")) return [...origins.admin];
  if (WEB_ONLY_PREFIXES.some((prefix) => isUnder(path, prefix))) return [...origins.web];
  return [...origins.web, ...origins.admin];
}

/** CORS middleware that picks the allowed origins per request path. */
export function corsPolicy(origins: CorsOrigins): RequestHandler {
  return cors((req, callback) => {
    callback(null, { origin: allowedOriginsFor(req.path, origins), credentials: true });
  });
}
