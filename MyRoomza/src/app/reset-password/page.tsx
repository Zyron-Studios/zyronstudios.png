import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/AuthCard";
import { ResetForm } from "@/components/AuthForms";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <AuthCard title="Choose a new password">
      {token ? <ResetForm token={token} /> : <p>This link is missing its token. <Link className="font-semibold text-royal-700 underline" href="/forgot-password">Request a new link</Link>.</p>}
    </AuthCard>
  );
}
