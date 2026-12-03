import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";

/**
 * Gives every request an id (`X-Request-Id` response header, `res.locals.requestId` — the error handler logs it)
 * and, when `log` is on, writes one line per finished request: method, path, status, duration.
 * Only the path is logged: query strings and bodies can carry tokens, emails or promo codes.
 */
export function requestLogger(opts: { log: boolean }): RequestHandler {
  return (req, res, next) => {
    const requestId = randomUUID();
    res.locals.requestId = requestId;
    res.setHeader("X-Request-Id", requestId);

    if (opts.log) {
      const start = process.hrtime.bigint();
      res.on("finish", () => {
        const ms = Number(process.hrtime.bigint() - start) / 1e6;
        const path = req.originalUrl.split("?")[0];
        console.log(`${req.method} ${path} ${res.statusCode} ${ms.toFixed(1)}ms id=${requestId}`);
      });
    }
    next();
  };
}
