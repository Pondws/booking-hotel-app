/**
 * One public Supabase bucket per environment, so test uploads never mix with real ones:
 * `images-dev` (developer machines), `images-stg` (staging), `images-prod` (production).
 * Inside a bucket, files go under one folder per feature (`IMAGE_FOLDERS` in @booking/shared).
 */
const BUCKET_NAME = /^[a-z0-9][a-z0-9-]*-(dev|stg|prod)$/;

/**
 * Why `bucket` can't be used under this `NODE_ENV`, or null if it can.
 * A non-production process (a dev machine, tests) never writes into a `-prod` bucket, and a production build
 * (staging or production — both run with NODE_ENV=production) never into a `-dev` one.
 */
export function bucketProblem(bucket: string, nodeEnv: "development" | "production" | "test"): string | null {
  const stage = BUCKET_NAME.exec(bucket)?.[1];
  if (!stage) return "must end with -dev, -stg or -prod (e.g. images-dev)";
  if (nodeEnv !== "production" && stage === "prod") return "a -prod bucket is only allowed with NODE_ENV=production";
  if (nodeEnv === "production" && stage === "dev") return "a -dev bucket is not allowed with NODE_ENV=production";
  return null;
}
