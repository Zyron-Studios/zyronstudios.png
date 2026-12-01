import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireProvider } from "@/server/auth";
import { listingProblems } from "@/server/listings";
import { getResidenceById } from "@/lib/repo";
import { filterOptions } from "@/lib/filterOptions";
import { Step1, Step2, Step3, Step4, Step6, Step7Submit } from "@/components/ListingSteps";
import { PhotoManager } from "@/components/PhotoManager";
import { ResidenceView } from "@/components/ResidenceView";

export const metadata: Metadata = { title: "Edit listing" };

const STEPS = ["Basics", "Location", "Rooms & pricing", "Facilities", "Photos", "Contact & rules", "Preview & submit"];

export default async function EditListing({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ step?: string; saved?: string }> }) {
  const u = await requireProvider();
  const { id } = await params, sp = await searchParams;
  const r = getResidenceById(id);
  if (!r) notFound();
  if (u.role !== "admin" && r.providerUserId !== u.id) redirect("/forbidden"); // ownership enforced server-side
  const step = Math.min(7, Math.max(1, Number(sp.step) || 1));
  const opts = filterOptions();

  return (
    <div className="space-y-6">
      <div><Link href="/provider" className="text-sm font-semibold text-royal-700 underline">← Back to dashboard</Link>
        <h1 className="mt-1 text-2xl font-extrabold text-navy-900">{r.name === "Untitled residence" ? "New listing" : r.name}</h1>
        <p className="text-sm text-muted">Status: <b className="capitalize">{r.status}</b>{(r.status === "published" || r.status === "paused") && " · saving changes will send this listing back for review"}</p></div>

      <nav aria-label="Listing steps"><ol className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-white p-1 shadow-card">
        {STEPS.map((l, i) => (
          <li key={l} className="shrink-0"><Link href={`/provider/listings/${id}/edit?step=${i + 1}`} aria-current={step === i + 1 ? "step" : undefined}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${step === i + 1 ? "bg-royal-600 text-white" : "text-navy-900 hover:bg-royal-50"}`}>
            <span aria-hidden className={`flex size-5 items-center justify-center rounded-full text-xs ${step === i + 1 ? "bg-white/25" : "bg-royal-100 text-royal-700"}`}>{i + 1}</span>{l}</Link></li>
        ))}
      </ol></nav>

      {sp.saved && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">Saved. Continue with {STEPS[step - 1]}.</p>}

      <div className={step === 7 ? "" : "card max-w-3xl p-5 sm:p-6"} key={step}>
        {step === 1 && <Step1 r={r} />}
        {step === 2 && <Step2 r={r} provinces={opts.provinces} cities={opts.cities} institutions={opts.institutions} />}
        {step === 3 && <Step3 r={r} />}
        {step === 4 && <Step4 r={r} />}
        {step === 5 && <><PhotoManager listingId={r.id} images={r.images} /><div className="mt-6 flex justify-between border-t border-line pt-4"><Link className="btn btn-outline" href={`/provider/listings/${id}/edit?step=4`}>Back</Link><Link className="btn btn-primary" href={`/provider/listings/${id}/edit?step=6`}>Continue</Link></div></>}
        {step === 6 && <Step6 r={r} />}
        {step === 7 && (
          <div className="space-y-6">
            <Step7Submit r={r} problems={listingProblems(id)} />
            <div className="overflow-hidden rounded-3xl border border-line bg-white"><ResidenceView r={r} mode="preview" /></div>
          </div>
        )}
      </div>
    </div>
  );
}
