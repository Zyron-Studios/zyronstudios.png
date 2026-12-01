import type { Metadata } from "next";
import Link from "next/link";
import { BudgetCalculator } from "@/components/BudgetCalculator";

export const metadata: Metadata = {
  title: "Student budget calculator",
  description: "Compare the true monthly cost of student accommodation: rent, utilities, Wi-Fi and transport against your income.",
  alternates: { canonical: "/tools/budget" },
};

export default async function BudgetPage({ searchParams }: { searchParams: Promise<{ rent?: string }> }) {
  const sp = await searchParams;
  const rent = /^\d{3,6}$/.test(sp.rent ?? "") ? sp.rent! : "";
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-sm font-bold uppercase tracking-wider text-coral-600">Free tool</p>
      <h1 className="font-display text-4xl font-extrabold tracking-tight text-navy-900 sm:text-5xl">Student budget calculator</h1>
      <p className="mt-2 max-w-2xl text-lg text-muted">Rent is only part of the cost. Add utilities, Wi-Fi and transport to see which place really fits your budget.</p>
      <div className="mt-8"><BudgetCalculator initialRent={rent} /></div>
      <p className="mt-8 text-sm text-muted">Ready to compare? <Link href="/accommodation" className="font-semibold text-royal-700 underline">Search accommodation within your budget</Link>.</p>
    </div>
  );
}
