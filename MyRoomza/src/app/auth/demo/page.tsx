import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { demoOAuthAllowed } from "@/server/oauth";
import { demoOAuthAction } from "@/app/actions/oauthDemo";
import { AuthCard } from "@/components/AuthCard";

export const metadata: Metadata = { title: "Demo sign-in", robots: { index: false } };
// Must render per request: whether demo sign-in is allowed depends on runtime env, not build-time env.
export const dynamic = "force-dynamic";

export default async function DemoOAuthPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!demoOAuthAllowed()) redirect("/sign-in");
  const sp = await searchParams;
  const provider = sp.provider === "apple" ? "Apple" : "Google";
  const role = sp.role === "provider" ? "provider" : "student";
  const email = `demo-${provider.toLowerCase()}-${role}@example.com`;
  return (
    <AuthCard title={`Continue with ${provider} (demo)`} intro="Demo mode: real Google and Apple sign-in isn't set up yet, so no real account is used."
      footer={<>Prefer email? <Link className="font-semibold text-royal-700 underline" href="/sign-in">Sign in with email</Link></>}>
      <form action={demoOAuthAction} className="space-y-4">
        <input type="hidden" name="provider" value={provider.toLowerCase()} />
        <input type="hidden" name="role" value={role} />
        <input type="hidden" name="next" value={sp.next ?? ""} />
        <div className="rounded-2xl border border-line bg-surface p-4 text-sm">
          <p className="font-bold text-navy-900">{role === "provider" ? "Demo Host" : "Demo Student"}</p>
          <p className="text-muted">{email}</p>
        </div>
        <button className="btn btn-primary w-full">Continue as {role === "provider" ? "Demo Host" : "Demo Student"}</button>
        <p className="text-xs text-muted">The site owner can switch on real {provider} sign-in by adding the {provider} keys to the server settings.</p>
      </form>
    </AuthCard>
  );
}
