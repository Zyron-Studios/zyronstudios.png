import type { Metadata } from "next";
import Link from "next/link";
import { Heart } from "lucide-react";
import { ResidenceCard } from "@/components/ResidenceCard";
import { requireUser } from "@/server/auth";
import { all } from "@/server/db";
import { getResidencesByIds } from "@/lib/repo";

export const metadata: Metadata = { title: "Saved residences", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function SavedPage() {
  const u = await requireUser("/saved");
  const ids = all<{ residence_id: string }>("SELECT residence_id FROM favourites WHERE user_id = ? ORDER BY created_at DESC", u.id).map((f) => f.residence_id);
  const items = getResidencesByIds(ids);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold text-navy-900">Saved residences</h1>
      <p className="mt-1 text-muted">Residences you&apos;ve saved to your account. Unpublished listings are hidden.</p>
      {items.length ? (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{items.map((r) => <li key={r.id}><ResidenceCard r={r} /></li>)}</ul>
      ) : (
        <div className="card mt-6 flex flex-col items-center gap-3 p-10 text-center">
          <Heart size={40} aria-hidden className="text-royal-600" />
          <h2 className="text-xl font-bold text-navy-900">Nothing saved yet</h2>
          <p className="max-w-md text-muted">Tap the heart on any residence to keep it here.</p>
          <Link href="/accommodation" className="btn btn-primary">Browse accommodation</Link>
        </div>
      )}
    </div>
  );
}
