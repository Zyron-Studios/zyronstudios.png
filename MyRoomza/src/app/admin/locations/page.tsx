import type { Metadata } from "next";
import { all } from "@/server/db";
import { addCampusAction, addCityAction, addInstitutionAction, toggleCityAction, toggleInstitutionAction } from "@/app/actions/admin";

export const metadata: Metadata = { title: "Locations" };

export default async function AdminLocations({ searchParams }: { searchParams: Promise<{ done?: string; error?: string }> }) {
  const sp = await searchParams;
  const provinces = all<{ slug: string; name: string }>("SELECT * FROM provinces ORDER BY name");
  const cities = all<{ slug: string; name: string; province_slug: string; featured: number; active: number }>("SELECT * FROM cities ORDER BY name");
  const insts = all<{ slug: string; name: string; active: number; n: number }>("SELECT i.slug, i.name, i.active, (SELECT COUNT(*) FROM campuses c WHERE c.institution_slug = i.slug) AS n FROM institutions i ORDER BY i.name");
  const prov = (name: string) => <select name={name} className="field !min-h-10" required aria-label="Province"><option value="">Province…</option>{provinces.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select>;
  return (
    <div className="space-y-8">
      <div><h1 className="text-3xl font-extrabold text-navy-900">Locations and institutions</h1>
        <p className="text-muted">Add cities, institutions and campuses without code changes. Mark coordinates as verified only when confirmed from an official source.</p>
        {sp.done && <p role="status" className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">Added and logged.</p>}
        {sp.error && <p role="alert" className="mt-3 rounded-xl bg-coral-100 p-3 text-sm font-semibold text-coral-700">{sp.error === "exists" ? "That entry already exists." : sp.error === "campus" ? "Check the campus details. Coordinates must be inside South Africa." : "Check the details and try again."}</p>}</div>

      <section className="card p-5" aria-labelledby="ac-h"><h2 id="ac-h" className="font-bold text-navy-900">Add a city or town</h2>
        <form action={addCityAction} className="mt-3 grid gap-2 sm:grid-cols-[1fr_14rem_auto]"><label className="sr-only" htmlFor="cn">City name</label><input id="cn" name="name" placeholder="City or town name" className="field !min-h-10" required maxLength={80} />{prov("province")}<button className="btn btn-primary !min-h-10">Add city</button></form></section>

      <section className="card p-5" aria-labelledby="ai-h"><h2 id="ai-h" className="font-bold text-navy-900">Add an institution</h2>
        <form action={addInstitutionAction} className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_2fr_auto]">
          <input name="name" placeholder="Official name" aria-label="Official name" className="field !min-h-10" required />
          <input name="shortName" placeholder="Short name" aria-label="Short name" className="field !min-h-10" />
          {prov("province")}
          <select name="type" aria-label="Type" className="field !min-h-10"><option value="university">University</option><option value="university-of-technology">University of technology</option><option value="comprehensive-university">Comprehensive university</option><option value="tvet-college">TVET college</option><option value="private-institution">Private institution</option><option value="other">Other</option></select>
          <input name="website" placeholder="https://official-site" aria-label="Official website" className="field !min-h-10" />
          <button className="btn btn-primary !min-h-10">Add</button></form></section>

      <section className="card p-5" aria-labelledby="ak-h"><h2 id="ak-h" className="font-bold text-navy-900">Add a campus</h2>
        <form action={addCampusAction} className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-[2fr_2fr_1.5fr_1fr_1fr_auto_auto]">
          <select name="institution" aria-label="Institution" className="field !min-h-10" required><option value="">Institution…</option>{insts.map((i) => <option key={i.slug} value={i.slug}>{i.name}</option>)}</select>
          <input name="name" placeholder="Campus name" aria-label="Campus name" className="field !min-h-10" required />
          <select name="city" aria-label="City" className="field !min-h-10" required><option value="">City…</option>{cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
          <input name="lat" placeholder="Latitude" aria-label="Latitude" inputMode="decimal" className="field !min-h-10" required />
          <input name="lng" placeholder="Longitude" aria-label="Longitude" inputMode="decimal" className="field !min-h-10" required />
          <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" name="verified" className="size-5" /> Verified</label>
          <button className="btn btn-primary !min-h-10">Add</button></form></section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="lc-h"><h2 id="lc-h" className="mb-2 font-bold text-navy-900">Cities ({cities.length})</h2>
          <ul className="max-h-96 divide-y divide-line overflow-y-auto rounded-2xl border border-line bg-white text-sm">{cities.map((c) => (
            <li key={c.slug} className="flex flex-wrap items-center justify-between gap-2 p-3"><span>{c.name} <span className="text-muted">· {provinces.find((p) => p.slug === c.province_slug)?.name}</span>{!c.active && <b className="ml-2 text-coral-700">inactive</b>}</span>
              <span className="flex gap-2">{(["featured", "active"] as const).map((f) => <form key={f} action={toggleCityAction}><input type="hidden" name="slug" value={c.slug} /><input type="hidden" name="field" value={f} /><button className="rounded-lg border border-line px-2 py-1 text-xs font-semibold hover:bg-royal-50">{f === "featured" ? (c.featured ? "Unfeature" : "Feature") : (c.active ? "Deactivate" : "Activate")}<span className="sr-only"> {c.name}</span></button></form>)}</span></li>))}</ul></section>
        <section aria-labelledby="li-h"><h2 id="li-h" className="mb-2 font-bold text-navy-900">Institutions ({insts.length})</h2>
          <ul className="max-h-96 divide-y divide-line overflow-y-auto rounded-2xl border border-line bg-white text-sm">{insts.map((i) => (
            <li key={i.slug} className="flex items-center justify-between gap-2 p-3"><span>{i.name} <span className="text-muted">· {i.n} campus{i.n === 1 ? "" : "es"}</span>{!i.active && <b className="ml-2 text-coral-700">inactive</b>}</span>
              <form action={toggleInstitutionAction}><input type="hidden" name="slug" value={i.slug} /><button className="rounded-lg border border-line px-2 py-1 text-xs font-semibold hover:bg-royal-50">{i.active ? "Deactivate" : "Activate"}<span className="sr-only"> {i.name}</span></button></form></li>))}</ul></section>
      </div>
    </div>
  );
}
