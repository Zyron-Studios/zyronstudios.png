import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ResidenceView } from "@/components/ResidenceView";
import { getResidenceById } from "@/lib/repo";
import { get } from "@/server/db";
import { moderateListingAction, removeListingAction, toggleFeaturedAction } from "@/app/actions/admin";

export const metadata: Metadata = { title: "Review listing" };

export default async function AdminReview({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params, sp = await searchParams;
  const r = getResidenceById(id);
  if (!r) notFound();
  const provider = r.providerUserId ? get<{ business_name: string; phone: string; email: string }>("SELECT p.business_name, p.phone, u.email FROM provider_profiles p JOIN users u ON u.id = p.user_id WHERE p.user_id = ?", r.providerUserId) : undefined;
  return (
    <div className="space-y-6">
      <Link href="/admin/listings" className="text-sm font-semibold text-royal-700 underline">← All listings</Link>
      <section className="card p-5" aria-labelledby="mod-h">
        <h1 id="mod-h" className="text-2xl font-extrabold text-navy-900">Moderate: {r.name}</h1>
        <p className="mt-1 text-sm text-muted">Status: <b className="capitalize">{r.status}</b>{r.isDemo && " · demo listing"}{r.featured && " · featured"}</p>
        {provider ? <p className="mt-1 text-sm text-muted">Provider: {provider.business_name} · {provider.email} · {provider.phone}</p> : <p className="mt-1 text-sm text-muted">No provider account linked.</p>}
        {r.reviewNote && <p className="mt-2 rounded-xl bg-surface p-3 text-sm"><b>Last note:</b> {r.reviewNote}</p>}
        {sp.error === "note" && <p role="alert" className="mt-2 rounded-xl bg-coral-100 p-3 text-sm font-semibold text-coral-700">A note (at least 5 characters) is required to reject or request changes.</p>}
        {sp.error === "confirm" && <p role="alert" className="mt-2 rounded-xl bg-coral-100 p-3 text-sm font-semibold text-coral-700">Type DELETE to confirm removal.</p>}
        <form action={moderateListingAction} className="mt-4 space-y-3">
          <input type="hidden" name="listingId" value={r.id} />
          <label htmlFor="note" className="block text-sm font-semibold">Note to provider (required to reject or request changes)</label>
          <textarea id="note" name="note" maxLength={1000} className="field min-h-24 py-3" />
          <div className="flex flex-wrap gap-2">
            <button name="decision" value="approve" className="btn btn-primary">Approve and publish</button>
            <button name="decision" value="changes" className="btn btn-outline">Request changes</button>
            <button name="decision" value="reject" className="btn btn-outline !text-coral-700">Reject</button>
            <button name="decision" value="pause" className="btn btn-outline">Pause</button>
            <button name="decision" value="unpublish" className="btn btn-outline">Unpublish</button>
          </div>
        </form>
        <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-line pt-4">
          <form action={toggleFeaturedAction}><input type="hidden" name="listingId" value={r.id} /><button className="btn btn-outline">{r.featured ? "Remove from featured" : "Mark as featured"}</button></form>
          <form action={removeListingAction} className="flex items-end gap-2"><input type="hidden" name="listingId" value={r.id} />
            <div><label htmlFor="confirm" className="mb-1 block text-xs font-bold uppercase text-muted">Type DELETE to remove permanently</label><input id="confirm" name="confirm" className="field !min-h-10" autoComplete="off" /></div>
            <button className="btn btn-outline !min-h-10 !text-coral-700">Remove listing</button></form>
        </div>
      </section>
      <div className="overflow-hidden rounded-3xl border border-line bg-white"><ResidenceView r={r} mode="preview" /></div>
    </div>
  );
}
