import "server-only";
import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { get, run, uid, now } from "./db";
import { site } from "@/config/site";

export type Role = "student" | "provider" | "admin";
export interface SessionUser {
  id: string; email: string; name: string; role: Role; emailVerified: boolean;
}

const COOKIE = "mr_session";
const SESSION_DAYS = 30;
const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

/* ---- passwords: scrypt with per-user salt (no plaintext storage) ---- */
export function hashPassword(pw: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}
export function verifyPassword(pw: string, stored: string): boolean {
  const [alg, saltHex, hashHex] = stored.split("$");
  if (alg !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = crypto.scryptSync(pw, Buffer.from(saltHex, "hex"), expected.length, { N: 16384, r: 8, p: 1 });
  return crypto.timingSafeEqual(actual, expected);
}
/** Minimum password policy: 10+ chars with a letter and a number. */
export function passwordProblem(pw: string): string | null {
  if (pw.length < 10) return "Use at least 10 characters.";
  if (pw.length > 200) return "Password is too long.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Include at least one letter and one number.";
  return null;
}

/* ---- sessions: random token in an httpOnly cookie, only its hash is stored ---- */
export async function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  run("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)", sha(token), userId, expires.toISOString(), now());
  (await cookies()).set(COOKIE, token, {
    // Secure (https-only) whenever the site is served over https. On a plain-http address (local network testing)
    // a Secure cookie would be silently dropped by the browser and sign-in would appear to do nothing.
    httpOnly: true, sameSite: "lax", secure: site.url.startsWith("https://"), path: "/", expires,
  });
}
export async function destroySession() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) run("DELETE FROM sessions WHERE token_hash = ?", sha(t));
  jar.delete(COOKIE);
}

export async function getUser(): Promise<SessionUser | null> {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const row = get<{ id: string; email: string; name: string; role: Role; email_verified_at: string | null; disabled_at: string | null; expires_at: string }>(
    `SELECT u.id, u.email, u.name, u.role, u.email_verified_at, u.disabled_at, s.expires_at
     FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`, sha(t));
  if (!row || row.disabled_at || row.expires_at < now()) return null;
  return { id: row.id, email: row.email, name: row.name, role: row.role, emailVerified: !!row.email_verified_at };
}

/** Server-side authorisation guards. Call these inside every protected page AND every server action. */
export async function requireUser(next = "/account"): Promise<SessionUser> {
  const u = await getUser();
  if (!u) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return u;
}
export async function requireRole(roles: Role[], next?: string): Promise<SessionUser> {
  const u = await requireUser(next);
  if (!roles.includes(u.role)) redirect("/forbidden");
  return u;
}
export const requireAdmin = () => requireRole(["admin"], "/admin");
export const requireProvider = () => requireRole(["provider", "admin"], "/provider");

/* ---- one-time tokens (email verification, password reset) ---- */
export function createToken(userId: string, purpose: "verify_email" | "reset_password", hours: number): string {
  const token = crypto.randomBytes(32).toString("base64url");
  run("INSERT INTO tokens (token_hash, user_id, purpose, expires_at) VALUES (?, ?, ?, ?)", sha(token), userId, purpose, new Date(Date.now() + hours * 36e5).toISOString());
  return token;
}
export function consumeToken(token: string, purpose: "verify_email" | "reset_password"): string | null {
  const row = get<{ user_id: string; expires_at: string; used_at: string | null }>(
    "SELECT user_id, expires_at, used_at FROM tokens WHERE token_hash = ? AND purpose = ?", sha(token), purpose);
  if (!row || row.used_at || row.expires_at < now()) return null;
  run("UPDATE tokens SET used_at = ? WHERE token_hash = ?", now(), sha(token));
  return row.user_id;
}

/* ---- request helpers ---- */
export async function clientKey(): Promise<string> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "local";
  return sha(ip).slice(0, 16); // hashed: raw IPs are not stored
}

/** Rate limit: max `limit` hits per `windowSec` for a key. Returns true when allowed. */
export function rateLimit(key: string, limit: number, windowSec: number): boolean {
  const nowS = Math.floor(Date.now() / 1000);
  const row = get<{ count: number; window_start: number }>("SELECT count, window_start FROM rate_limits WHERE key = ?", key);
  if (!row || nowS - row.window_start >= windowSec) {
    run("INSERT OR REPLACE INTO rate_limits (key, count, window_start) VALUES (?, 1, ?)", key, nowS);
    return true;
  }
  if (row.count >= limit) return false;
  run("UPDATE rate_limits SET count = count + 1 WHERE key = ?", key);
  return true;
}

export function audit(actor: SessionUser | null, action: string, targetType?: string, targetId?: string, detail?: string) {
  run("INSERT INTO audit_logs (actor_id, actor_email, action, target_type, target_id, detail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    actor?.id ?? null, actor?.email ?? null, action, targetType ?? null, targetId ?? null, detail ?? null, now());
}

export { uid };
