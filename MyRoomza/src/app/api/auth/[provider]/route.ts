import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { authorizeUrl, demoOAuthAllowed, isProvider, oauthConfigured } from "@/server/oauth";
import { clientKey, rateLimit } from "@/server/auth";
import { safeNext } from "@/server/validate";
import { site } from "@/config/site";

export const dynamic = "force-dynamic";

/** Starts "Continue with Google/Apple": sets a short-lived state cookie, then sends the browser to the provider. */
export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  const url = new URL(req.url);
  const back = (q: string) => NextResponse.redirect(new URL(`/sign-in?${q}`, site.url));
  if (!isProvider(provider)) return back("error=oauth");
  if (!oauthConfigured(provider)) {
    if (!demoOAuthAllowed()) return back(`error=oauth-not-configured&provider=${provider}`);
    const q = new URLSearchParams({ provider });
    for (const k of ["next", "role"]) { const v = url.searchParams.get(k); if (v) q.set(k, v); }
    return NextResponse.redirect(new URL(`/auth/demo?${q}`, site.url)); // demo sign-in so the button always does something
  }
  if (!rateLimit(`oauth:${await clientKey()}`, 30, 600)) return back("error=oauth-busy");

  const state = crypto.randomBytes(24).toString("base64url"), nonce = crypto.randomBytes(24).toString("base64url");
  const role = url.searchParams.get("role") === "provider" ? "provider" : "student";
  const payload = JSON.stringify({ state, nonce, role, next: safeNext(url.searchParams.get("next"), "") });
  const res = NextResponse.redirect(authorizeUrl(provider, state, nonce));
  const https = site.url.startsWith("https://");
  // Apple returns by cross-site POST, so its cookie needs SameSite=None (which requires https).
  res.cookies.set("mr_oauth", payload, { httpOnly: true, secure: https, sameSite: provider === "apple" && https ? "none" : "lax", path: "/", maxAge: 600 });
  return res;
}
