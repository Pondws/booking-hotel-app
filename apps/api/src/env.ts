import path from "node:path";
import { z } from "zod";
import { bucketProblem } from "./lib/storage/bucket";

const originList = z
  .string()
  .transform((v) =>
    v
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  )
  .pipe(z.array(z.url()).min(1));

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(8000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  // Browser origins per app (comma-separated). Admin routes accept only ADMIN_ORIGINS,
  // customer auth only WEB_ORIGINS, public routes both — see lib/cors-policy.ts.
  WEB_ORIGINS: originList.default(["http://localhost:3000"]),
  ADMIN_ORIGINS: originList.default(["http://localhost:3001"]),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
  AUTH_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  // Per-IP limit for all /api/* requests (floods only; auth has its own stricter limits above).
  API_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  API_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
  // One log line per request (method, path, status, ms, request id). Off in tests.
  REQUEST_LOG: z.stringbool().default(true),
  // Number of reverse-proxy hops in front of the API (Express "trust proxy"). Never `true`.
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  // `mock` keeps intents in memory (tests / local dev without Stripe keys); never in production.
  PAYMENT_PROVIDER: z.enum(["stripe", "mock"]).default("stripe"),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  // How often the maintenance job runs (expire lapsed holds, delete expired sessions/reset tokens). 0 = off.
  MAINTENANCE_INTERVAL_MS: z.coerce.number().int().min(0).default(60000),
  // Where uploaded images are written (served at /uploads/*). Relative to the API's working directory.
  UPLOAD_DIR: z
    .string()
    .min(1)
    .default("uploads")
    .transform((v) => path.resolve(v)),
  // Where uploaded images go: `local` = UPLOAD_DIR on this machine (dev; lost when a container is replaced),
  // `supabase` = a public Supabase Storage bucket.
  STORAGE_PROVIDER: z.enum(["local", "supabase"]).default("local"),
  SUPABASE_URL: z.url().optional(),
  // Secret / service_role key: server only, never NEXT_PUBLIC_*.
  SUPABASE_SECRET_KEY: z.string().optional(),
  // One bucket per environment: images-dev / images-stg / images-prod (lib/storage/bucket.ts). No default on purpose.
  SUPABASE_STORAGE_BUCKET: z.string().optional(),
}).superRefine((v, ctx) => {
  if (v.STORAGE_PROVIDER === "supabase") {
    if (!v.SUPABASE_URL) {
      ctx.addIssue({ code: "custom", path: ["SUPABASE_URL"], message: "SUPABASE_URL is required" });
    }
    if (!v.SUPABASE_SECRET_KEY) {
      ctx.addIssue({ code: "custom", path: ["SUPABASE_SECRET_KEY"], message: "SUPABASE_SECRET_KEY is required" });
    }
    const problem = v.SUPABASE_STORAGE_BUCKET
      ? bucketProblem(v.SUPABASE_STORAGE_BUCKET, v.NODE_ENV)
      : "is required (images-dev / images-stg / images-prod)";
    if (problem) {
      ctx.addIssue({ code: "custom", path: ["SUPABASE_STORAGE_BUCKET"], message: `SUPABASE_STORAGE_BUCKET ${problem}` });
    }
  }
  if (v.PAYMENT_PROVIDER === "mock" && v.NODE_ENV === "production") {
    ctx.addIssue({
      code: "custom",
      path: ["PAYMENT_PROVIDER"],
      message: "PAYMENT_PROVIDER=mock is not allowed in production",
    });
  }
  if (v.PAYMENT_PROVIDER === "stripe") {
    if (!v.STRIPE_SECRET_KEY?.startsWith("sk_")) {
      ctx.addIssue({ code: "custom", path: ["STRIPE_SECRET_KEY"], message: "STRIPE_SECRET_KEY (sk_…) is required" });
    }
    if (!v.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_")) {
      ctx.addIssue({
        code: "custom",
        path: ["STRIPE_WEBHOOK_SECRET"],
        message: "STRIPE_WEBHOOK_SECRET (whsec_…) is required",
      });
    }
  }
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment variables:", z.flattenError(parsed.error).fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
