import type { Metadata } from "next";
import Link from "next/link";
import { LegalDocument } from "@/components/LegalDocument";
import { getLegalDoc } from "@/content/legal";

export const metadata: Metadata = { title: "Safety and scam awareness", description: "How to avoid student accommodation scams and what to do if something looks wrong.", alternates: { canonical: "/safety" } };

export default function SafetyPage() {
  const doc = getLegalDoc("safety")!;
  return (
    <>
      <LegalDocument doc={doc} draft={false} />
      <div className="mx-auto max-w-6xl px-4 pb-12 sm:px-6"><Link href="/report" className="btn btn-accent">Report a listing</Link></div>
    </>
  );
}
