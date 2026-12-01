import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Access denied", robots: { index: false } };

export default function Forbidden() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="text-6xl font-extrabold text-coral-600">403</p>
      <h1 className="mt-3 text-2xl font-extrabold text-navy-900">You don&apos;t have access to that page</h1>
      <p className="mt-2 text-muted">Your account doesn&apos;t have permission to view this area.</p>
      <Link href="/" className="btn btn-primary mt-6">Go home</Link>
    </div>
  );
}
