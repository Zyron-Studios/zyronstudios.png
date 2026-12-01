import "server-only";
import crypto from "node:crypto";
import { get, run, uid, now } from "./db";
import { site } from "@/config/site";
import { OAUTH_FAILURES, type OAuthFailure } from "@/lib/oauthMessages";

export type OAuthProvider = "google" | "apple";
export const isProvider = (v: string): v is OAuthProvider => v === "google" || v === "apple";

const env = (k: string) => (process.env[k] ?? "").trim();

/** Which providers have credentials. Buttons are always shown; unconfigured ones explain themselves when pressed. */
export function oauthConfigured(p: OAuthProvider): boolean {
  return p === "google"
    ? !!(env("GOOGLE_CLIENT_ID") && env("GOOGLE_CLIENT_SECRET"))
    : !!(env("APPLE_CLIENT_ID") && env("APPLE_TEAM_ID") && env("APPLE_KEY_ID") && env("APPLE_PRIVATE_KEY"));
}

/** Without real Google/Apple keys, local development (or OAUTH_DEMO=1) offers a clearly labelled demo sign-in instead. Never in production by default. */
export const demoOAuthAllowed = () => process.env.NODE_ENV !== "production" || process.env.OAUTH_DEMO === "1";

export const redirectUri = (p: OAuthProvider) => `${site.url}/api/auth/${p}/callback`;

export function authorizeUrl(p: OAuthProvider, state: string, nonce: string): string {
  if (p === "google") {
    const q = new URLSearchParams({ client_id: env("GOOGLE_CLIENT_ID"), redirect_uri: redirectUri(p), response_type: "code", scope: "openid email profile", state, nonce, prompt: "select_account" });
    return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
  }
  const q = new URLSearchParams({ client_id: env("APPLE_CLIENT_ID"), redirect_uri: redirectUri(p), response_type: "code", response_mode: "form_post", scope: "name email", state, nonce });
  return `https://appleid.apple.com/auth/authorize?${q}`;
}

const b64u = (b: Buffer | string) => Buffer.from(b).toString("base64url");

/** Apple's "client secret" is a short-lived ES256 JWT signed with the .p8 key from the Apple developer account. */
function appleClientSecret(): string {
  const header = b64u(JSON.stringify({ alg: "ES256", kid: env("APPLE_KEY_ID"), typ: "JWT" }));
  const iat = Math.floor(Date.now() / 1000);
  const payload = b64u(JSON.stringify({ iss: env("APPLE_TEAM_ID"), iat, exp: iat + 300, aud: "https://appleid.apple.com", sub: env("APPLE_CLIENT_ID") }));
  const key = env("APPLE_PRIVATE_KEY").replace(/\\n/g, "\n");
  const sig = crypto.sign("sha256", Buffer.from(`${header}.${payload}`), { key, dsaEncoding: "ieee-p1363" });
  return `${header}.${payload}.${b64u(sig)}`;
}

export interface OAuthProfile { sub: string; email: string; name: string }

const fail = (code: OAuthFailure) => ({ error: OAUTH_FAILURES[code], code });

/**
 * Exchanges the authorization code for an ID token. The token comes straight from the provider's token endpoint
 * over TLS with our client secret, so (per OpenID Connect Core 3.1.3.7) its claims are validated rather than its
 * signature: issuer, audience, expiry and the nonce we generated.
 */
export async function exchangeCode(p: OAuthProvider, code: string, nonce: string, appleUserJson?: string): Promise<OAuthProfile | { error: string; code: OAuthFailure }> {
  const clientId = p === "google" ? env("GOOGLE_CLIENT_ID") : env("APPLE_CLIENT_ID");
  const body = new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirectUri(p), client_id: clientId, client_secret: p === "google" ? env("GOOGLE_CLIENT_SECRET") : appleClientSecret() });
  let tok: { id_token?: string };
  try {
    const res = await fetch(p === "google" ? "https://oauth2.googleapis.com/token" : "https://appleid.apple.com/auth/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body,
    });
    if (!res.ok) return fail("rejected");
    tok = await res.json();
  } catch { return fail("unreachable"); }
  if (!tok.id_token) return fail("no-identity");

  let c: Record<string, unknown>;
  try { c = JSON.parse(Buffer.from(tok.id_token.split(".")[1], "base64url").toString("utf8")); } catch { return fail("bad-token"); }
  const issOk = p === "google" ? c.iss === "https://accounts.google.com" || c.iss === "accounts.google.com" : c.iss === "https://appleid.apple.com";
  if (!issOk || c.aud !== clientId || typeof c.exp !== "number" || c.exp * 1000 < Date.now() || c.nonce !== nonce) return fail("unverified");
  const verified = c.email_verified === true || c.email_verified === "true";
  if (typeof c.email !== "string" || !verified) return fail("no-email");

  let name = typeof c.name === "string" ? c.name : "";
  if (!name && appleUserJson) { // Apple only sends the name once, in the form post, on first authorisation
    try { const u = JSON.parse(appleUserJson) as { name?: { firstName?: string; lastName?: string } }; name = [u.name?.firstName, u.name?.lastName].filter(Boolean).join(" "); } catch { /* ignore */ }
  }
  return { sub: String(c.sub), email: c.email.toLowerCase(), name: name.trim() || c.email.split("@")[0] };
}

/** Finds the account for a verified provider email, or creates one. Returns null for a disabled account. */
export function findOrCreateOAuthUser(profile: OAuthProfile, role: "student" | "provider"): { id: string; created: boolean } | null {
  const existing = get<{ id: string; disabled_at: string | null; email_verified_at: string | null }>("SELECT id, disabled_at, email_verified_at FROM users WHERE email = ?", profile.email);
  if (existing) {
    if (existing.disabled_at) return null;
    if (!existing.email_verified_at) {
      // Whoever created this account never proved they own the email; the provider just did. Revoke the old
      // password and sessions so a squatter who registered first cannot keep access (pre-account takeover).
      run("UPDATE users SET email_verified_at = ?, password_hash = '!oauth', updated_at = ? WHERE id = ?", now(), now(), existing.id);
      run("DELETE FROM sessions WHERE user_id = ?", existing.id);
    }
    return { id: existing.id, created: false };
  }
  const id = uid(), t = now();
  // "!oauth" is not a valid scrypt hash, so this account cannot be signed into with a password until the user sets one via "Forgot password".
  run("INSERT INTO users (id, email, password_hash, name, role, email_verified_at, created_at, updated_at) VALUES (?, ?, '!oauth', ?, ?, ?, ?, ?)", id, profile.email, profile.name.slice(0, 80), role, t, t, t);
  return { id, created: true };
}
