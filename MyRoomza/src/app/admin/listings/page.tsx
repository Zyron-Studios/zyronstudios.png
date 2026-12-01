import type { Metadata } from "next";
import Link from "next/link";
import { cityName, getAllResidences } from "@/lib/repo";
import { expireStale } from "@/server/listings";
import { LISTING_STATUSES } from "@/lib/types";

export const metadata: Metadata = { title: "Listings" };

export default async function AdminListings({ searchParams }: { searchParams: Promise<{ status?: string; demo?: string; done?: string }> }) {
  const sp = await searchParams;
  expireStale();
  let list = getAllResidences();
  if (sp.status) list = list.filter((r) => r.status === sp.status);
  if (sp.demo) list = list.filter((r) => r.isDemo);
  list.sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));
  return (
    <div>
      <h1 className="text-3xl font-extrabold text-navy-900">Listings</h1>
      {sp.done && <p role="status" className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">Action completed and logged.</p>}
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        <Link href="/admin/listings" className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${!sp.status ? "border-royal-600 bg-royal-600 text-white" : "border-line bg-white"}`}>All</Link>
        {LISTING_STATUSES.map((s) => <Link key={s} href={`/admin/listings?status=${s}`} className={`rounded-full border px-3 py-1.5 text-sm font-semibold capitalize ${sp.status === s ? "border-royal-600 bg-royal-600 text-white" : "border-line bg-white"}`}>{s}</Link>)}
      </div>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <caption className="sr-only">Listings</caption>
          <thead className="bg-surface"><tr><th scope="col" className="p-3">Name</th><th scope="col" className="p-3">Location</th><th scope="col" className="p-3">Status</th><th scope="col" className="p-3">Updated</th><th scope="col" className="p-3"><span className="sr-only">Review</span></th></tr></thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id} className="border-t border-line">
                <th scope="row" className="p-3 font-semibold">{r.name}{r.isDemo && <span className="ml-2 rounded bg-navy-900 px-1.5 py-0.5 text-[10px] text-white">DEMO</span>}</th>
                <td className="p-3 text-muted">{cityName(r.citySlug) || "-"}</td>
                <td className="p-3 capitalize">{r.status}</td>
                <td className="p-3 text-muted">{new Date(r.updatedAt).toLocaleDateString("en-ZA")}</td>
                <td className="p-3 text-right"><Link className="font-semibold text-royal-700 underline" href={`/admin/listings/${r.id}`}>Review<span className="sr-only"> {r.name}</span></Link></td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted">No listings match.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
