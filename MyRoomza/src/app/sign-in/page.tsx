import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/AuthCard";
import { SignInForm } from "@/components/AuthForms";
import { OAuthButtons, oauthErrorMessage } from "@/components/OAuthButtons";
import { getUser } from "@/server/auth";
import { safeNext } from "@/server/validate";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next, "");
  if (await getUser()) redirect(next || "/account");
  return (
    <AuthCard title="Sign in" intro={sp.reason === "save" ? "Sign in to save residences to your account." : sp.reset ? "Password updated. Sign in with your new password." : "Welcome back to MyRoomza."}
      footer={<>New here? <Link className="font-semibold text-royal-700 underline" href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Create an account</Link></>}>
      {oauthErrorMessage(sp.error, sp.provider, sp.reason) && <p role="alert" className="mb-4 rounded-xl bg-coral-100 p-3 text-sm font-semibold text-coral-700">{oauthErrorMessage(sp.error, sp.provider, sp.reason)}</p>}
      <OAuthButtons next={next} />
      <div className="mt-5"><SignInForm next={next} /></div>
    </AuthCard>
  );
}
