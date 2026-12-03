import type { RequestHandler } from "express";

const HSTS = "max-age=15552000; includeSubDomains"; // 180 days

/**
 * Security headers for a JSON API (no helmet — the API never serves HTML). The page-level CSP of each web app
 * is set by that app; this one only stops an API response being framed, sniffed or rendered as a document.
 * HSTS only in production, where the API sits behind HTTPS (sending it on http://localhost would stick).
 */
export function securityHeaders(opts: { hsts: boolean }): RequestHandler {
  return (_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    if (opts.hsts) res.setHeader("Strict-Transport-Security", HSTS);
    next();
  };
}
