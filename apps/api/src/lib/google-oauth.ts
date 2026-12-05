import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { env } from "../env";

/**
 * Google sign-in: OAuth 2.0 authorization-code flow with PKCE, REST via fetch (no SDK).
 * The ID token comes straight from Google's token endpoint over TLS, so its signature needn't be
 * checked (OpenID Connect Core §3.1.3.7); iss / aud / exp / email_verified still are.
 */
const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const ISSUERS = ["accounts.google.com", "https://accounts.google.com"];
const TIMEOUT_MS = 10_000;

export type GoogleConfig = { clientId: string; clientSecret: string; redirectUri: string };

/** null when GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are not set. */
export function googleConfig(): GoogleConfig | null {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return null;
  return { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET, redirectUri: env.GOOGLE_REDIRECT_URI };
}

export const randomUrlToken = (): string => randomBytes(32).toString("base64url");

const pkceChallenge = (verifier: string): string => createHash("sha256").update(verifier).digest("base64url");

export function googleAuthUrl(config: GoogleConfig, state: string, codeVerifier: string): string {
  const url = new URL(AUTH_URL);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: pkceChallenge(codeVerifier),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return url.toString();
}

const tokenResponseSchema = z.object({ id_token: z.string() });

const idTokenClaimsSchema = z.object({
  iss: z.string(),
  aud: z.string(),
  exp: z.number(),
  sub: z.string().min(1).max(255),
  email: z.string().max(254),
  email_verified: z.boolean(),
  name: z.string().optional(),
});

export class GoogleAuthError extends Error {
  override name = "GoogleAuthError";
}

/** Exchanges the callback's code for the user's verified Google identity. Throws GoogleAuthError. */
export async function exchangeGoogleCode(
  config: GoogleConfig,
  code: string,
  codeVerifier: string,
): Promise<{ sub: string; email: string; name: string }> {
  let res: Response;
  try {
    res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri,
        grant_type: "authorization_code",
        code_verifier: codeVerifier,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new GoogleAuthError("Token request failed");
  }
  if (!res.ok) throw new GoogleAuthError(`Token endpoint answered ${res.status}`);

  const body = tokenResponseSchema.safeParse(await res.json().catch(() => null));
  if (!body.success) throw new GoogleAuthError("Token response has no id_token");

  const payload = body.data.id_token.split(".")[1];
  let decoded: unknown = null;
  try {
    decoded = payload ? JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) : null;
  } catch {
    // handled below
  }
  const claims = idTokenClaimsSchema.safeParse(decoded);
  if (!claims.success) throw new GoogleAuthError("Malformed ID token");
  const c = claims.data;
  if (!ISSUERS.includes(c.iss) || c.aud !== config.clientId || c.exp * 1000 <= Date.now()) {
    throw new GoogleAuthError("ID token is not for this app or has expired");
  }
  if (!c.email_verified) throw new GoogleAuthError("Google email is not verified");
  return { sub: c.sub, email: c.email, name: c.name ?? "" };
}
