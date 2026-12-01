import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/AuthCard";
import { consumeToken } from "@/server/auth";
import { run, now } from "@/server/db";

export const metadata: Metadata = { title: "Verify email", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const userId = token ? consumeToken(token, "verify_email") : null;
  if (userId) { run("UPDATE users SET email_verified_at = ?, updated_at = ? WHERE id = ?", now(), now(), userId); }
  return (
    <AuthCard title={userId ? "Email verified" : "Link not valid"}>
      <p className="text-sm text-muted">{userId ? "Thank you. Your email address is now verified." : "This verification link is invalid, already used, or has expired. Sign in and request a new one from your account page."}</p>
      <Link href="/account" className="btn btn-primary mt-5 w-full">Go to my account</Link>
    </AuthCard>
  );
}
