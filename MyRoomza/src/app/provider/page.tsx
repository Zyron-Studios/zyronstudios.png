import Link from "next/link";
import { redirect } from "next/navigation";
import { Eye, PauseCircle, PencilLine, PlayCircle, Plus, RefreshCw, Trash2 } from "lucide-react";
import { requireProvider } from "@/server/auth";
import { get } from "@/server/db";
import { expireStale } from "@/server/listings";
import { getResidencesByProvider, cityName } from "@/lib/repo";
import { STATUS_INFO, LISTING_STATUSES } from "@/lib/types";
import { createDraftAction, deleteListingAction, setListingStatusAction, updateAvailabilityAction } from "@/app/actions/provider";

const badge: Record<string, string> = {
  draft: "bg-slate-100 text-slate-800", pending: "bg-amber-100 text-amber-900", published: "bg-emerald-100 text-emerald-900",
  rejected: "bg-coral-100 text-coral-700", paused: "bg-royal-100 text-royal-700", expired: "bg-slate-200 text-slate-800",
};

export default async function ProviderDashboard({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await requireProvider();
  const sp = await searchParams;
  if (!get("SELECT 1 FROM provider_profiles WHERE user_id = ?", u.id)) redirect("/provider/onboarding");
  expireStale();
  const listings = getResidencesByProvider(u.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-3xl font-extrabold text-navy-900">Your listings</h1><p className="text-muted">Create, edit and manage your residences.</p></div>
        <form action={createDraftAction}><button className="btn btn-accent"><Plus size={18} aria-hidden /> New listing</button></form>
      </div>

      {sp.submitted && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">Submitted. Our team will review your listing. Its status will change to Published or Rejected, with a note.</p>}
      {sp.availability && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">Availability updated.</p>}
      {sp.error === "date" && <p role="alert" className="rounded-xl bg-coral-100 p-3 text-sm font-semibold text-coral-700">Enter a valid date.</p>}

      {listings.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-10 text-center">
          <h2 className="text-xl font-bold text-navy-900">You haven&apos;t created a listing yet</h2>
          <p className="max-w-md text-muted">A guided form walks you through details, location, rooms, facilities, photos and contact info. Nothing goes public until our team has reviewed it.</p>
          <form action={createDraftAction}><button className="btn btn-accent">Create your first listing</button></form>
        </div>
      ) : (
        <ul className="space-y-4">
          {listings.map((r) => (
            <li key={r.id} className="card p-5" data-testid="provider-listing">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-navy-900">{r.name}</h2>
                  <p className="text-sm text-muted">{[r.suburb, cityName(r.citySlug)].filter(Boolean).join(", ") || "Location not set"} · updated {new Date(r.updatedAt).toLocaleDateString("en-ZA")}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${badge[r.status]}`}>{r.status === "pending" ? "Pending review" : r.status}</span>
              </div>
              <p className="mt-2 text-sm text-muted">{STATUS_INFO[r.status]}</p>
              {r.reviewNote && <p className="mt-2 rounded-xl bg-surface p-3 text-sm"><b>Reviewer note:</b> {r.reviewNote}</p>}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Link href={`/provider/listings/${r.id}/edit?step=1`} className="btn btn-outline !min-h-10"><PencilLine size={16} aria-hidden /> Edit</Link>
                <Link href={`/residences/${r.slug}`} className="btn btn-outline !min-h-10"><Eye size={16} aria-hidden /> Preview</Link>
                {r.status === "published" && <form action={setListingStatusAction}><input type="hidden" name="listingId" value={r.id} /><input type="hidden" name="to" value="paused" /><button className="btn btn-outline !min-h-10"><PauseCircle size={16} aria-hidden /> Pause</button></form>}
                {r.status === "paused" && <form action={setListingStatusAction}><input type="hidden" name="listingId" value={r.id} /><input type="hidden" name="to" value="published" /><button className="btn btn-outline !min-h-10"><PlayCircle size={16} aria-hidden /> Resume</button></form>}
                {r.status === "expired" && <form action={setListingStatusAction}><input type="hidden" name="listingId" value={r.id} /><input type="hidden" name="to" value="renew" /><button className="btn btn-primary !min-h-10"><RefreshCw size={16} aria-hidden /> Renew</button></form>}
                {(r.status === "draft" || r.status === "rejected") && <form action={deleteListingAction}><input type="hidden" name="listingId" value={r.id} /><button className="btn btn-outline !min-h-10 !text-coral-700"><Trash2 size={16} aria-hidden /> Delete</button></form>}
              </div>
              {(r.status === "published" || r.status === "paused") && (
                <form action={updateAvailabilityAction} className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-4">
                  <input type="hidden" name="listingId" value={r.id} />
                  <div><label htmlFor={`av-${r.id}`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-muted">Available from</label><input id={`av-${r.id}`} type="date" name="availableFrom" defaultValue={r.availableFrom ?? ""} className="field !min-h-10" /></div>
                  <button className="btn btn-outline !min-h-10">Update availability</button>
                  <p className="basis-full text-xs text-muted">Availability updates go live immediately. Other edits send the listing back for review.</p>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}

      <section className="card p-5" aria-labelledby="legend-h">
        <h2 id="legend-h" className="font-bold text-navy-900">What the statuses mean</h2>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">{LISTING_STATUSES.map((s) => <div key={s}><dt className="font-semibold capitalize">{s === "pending" ? "Pending review" : s}</dt><dd className="text-muted">{STATUS_INFO[s]}</dd></div>)}</dl>
        <p className="mt-3 text-sm text-muted">Analytics and billing are not available yet, so no figures are shown.</p>
      </section>
    </div>
  );
}
