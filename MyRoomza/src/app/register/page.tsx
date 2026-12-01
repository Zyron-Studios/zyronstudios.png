import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/AuthCard";
import { RegisterForm } from "@/components/AuthForms";
import { OAuthButtons } from "@/components/OAuthButtons";
import { getUser } from "@/server/auth";
import { safeNext } from "@/server/validate";

export const metadata: Metadata = { title: "Create your account", robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (await getUser()) redirect("/account");
  const refCode = /^[A-Za-z0-9]{6,12}$/.test(sp.ref ?? "") ? sp.ref!.toUpperCase() : "";
  return (
    <AuthCard title="Create your account" intro="Browsing is free without an account. An account lets you save residences and contact providers faster."
      footer={<>Already registered? <Link className="font-semibold text-royal-700 underline" href="/sign-in">Sign in</Link></>}>
      <OAuthButtons next={safeNext(sp.next, "")} role={sp.role} refCode={refCode} />
      <div className="mt-5"><RegisterForm next={safeNext(sp.next, "")} defaultRole={sp.role === "provider" ? "provider" : "student"} refCode={refCode} /></div>
    </AuthCard>
  );
}
