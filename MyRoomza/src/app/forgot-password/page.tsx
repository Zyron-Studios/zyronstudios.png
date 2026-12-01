import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/AuthCard";
import { ForgotForm } from "@/components/AuthForms";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default function ForgotPage() {
  return (
    <AuthCard title="Reset your password" intro="Enter your email and we will send a reset link if an account exists."
      footer={<Link className="font-semibold text-royal-700 underline" href="/sign-in">Back to sign in</Link>}>
      <ForgotForm />
    </AuthCard>
  );
}
