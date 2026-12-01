import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { exchangeCode, findOrCreateOAuthUser, isProvider, oauthConfigured } from "@/server/oauth";
import { audit, createSession } from "@/server/auth";
import { safeNext } from "@/server/validate";
import { site } from "@/config/site";

export const dynamic = "force-dynamic";

async function finish(provider: string, code: string | null, state: string | null, error: string | null, appleUser?: string) {
  const back = (q: string) => NextResponse.redirect(new URL(`/sign-in?${q}`, site.url), 303);
  const jar = await cookies();
  const raw = jar.get("mr_oauth")?.value;
  jar.delete("mr_oauth");
  if (!isProvider(provider) || !oauthConfigured(provider)) return back("error=oauth");
  if (error || !code) return back("error=oauth-cancelled");
  let saved: { state: string; nonce: string; role: "student" | "provider"; next: string };
  try { saved = JSON.parse(raw ?? ""); } catch { return back("error=oauth-expired"); }
  if (!state || state !== saved.state) return back("error=oauth-expired");

  const profile = await exchangeCode(provider, code, saved.nonce, appleUser);
  if ("error" in profile) return back(`error=oauth-failed&reason=${profile.code}`);
  const user = findOrCreateOAuthUser(profile, saved.role);
  if (!user) return back("error=oauth-disabled");
  await createSession(user.id);
  audit(null, user.created ? `oauth.register.${provider}` : `oauth.login.${provider}`, "user", user.id);
  const dest = saved.next || (user.created && saved.role === "provider" ? "/provider/onboarding" : "/account/profile");
  return NextResponse.redirect(new URL(safeNext(dest, "/account"), site.url), 303);
}

export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const u = new URL(req.url);
  return finish((await params).provider, u.searchParams.get("code"), u.searchParams.get("state"), u.searchParams.get("error"));
}

/** Apple posts the result (response_mode=form_post). */
export async function POST(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const f = await req.formData();
  const s = (k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : null);
  return finish((await params).provider, s("code"), s("state"), s("error"), s("user") ?? undefined);
}
