import express from "express";
import { env } from "./env";
import { corsPolicy } from "./lib/cors-policy";
import { errorHandler } from "./middleware/error-handler";
import { notFound } from "./middleware/not-found";
import { apiLimiter } from "./middleware/rate-limit";
import { requestLogger } from "./middleware/request-logger";
import { securityHeaders } from "./middleware/security-headers";
import { adminRouter } from "./routes/admin";
import { authRouter } from "./routes/auth";
import { bookingsRouter } from "./routes/bookings";
import { healthRouter } from "./routes/health";
import { amenitiesRouter } from "./routes/amenities";
import { dealsRouter } from "./routes/deals";
import { destinationsRouter } from "./routes/destinations";
import { hotelsRouter } from "./routes/hotels";
import { rewardsRouter } from "./routes/rewards";
import { wishlistsRouter } from "./routes/wishlists";
import { webhooksRouter } from "./routes/webhooks";

export const JSON_BODY_LIMIT = "100kb";

export const app = express();

// Hop count only, so X-Forwarded-For cannot be spoofed past the known proxies (req.ip
// feeds the auth rate limiter and session rows).
app.set("trust proxy", env.TRUST_PROXY);
app.disable("x-powered-by");

// Request id + access log first, so every response (CORS rejections and 429s included) carries both.
app.use(requestLogger({ log: env.REQUEST_LOG }));
app.use(securityHeaders({ hsts: env.NODE_ENV === "production" }));
app.use(corsPolicy({ web: env.WEB_ORIGINS, admin: env.ADMIN_ORIGINS }));
// Webhooks need the raw body for signature checks — mount before the JSON parser. They also skip the
// per-IP API limiter below: Stripe sends from a few IPs and retries on 429, and the signature gates them.
app.use("/api/webhooks", webhooksRouter);
app.use("/api", apiLimiter);
// Every JSON body we accept is a small form; larger ones get 413 from the error handler.
app.use(express.json({ limit: JSON_BODY_LIMIT }));

// Uploaded images (see routes/admin/uploads.ts). Never executed or sniffed as anything but the stored type.
app.use(
  "/uploads",
  express.static(env.UPLOAD_DIR, {
    index: false,
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Security-Policy", "default-src 'none'");
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  }),
);

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/hotels", hotelsRouter);
app.use("/api/amenities", amenitiesRouter);
app.use("/api/deals", dealsRouter);
app.use("/api/destinations", destinationsRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/rewards", rewardsRouter);
app.use("/api/wishlists", wishlistsRouter);
app.use("/api/admin", adminRouter);

app.use(notFound);
app.use(errorHandler);
