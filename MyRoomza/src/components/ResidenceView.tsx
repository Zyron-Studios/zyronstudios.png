import Link from "next/link";
import dynamic from "next/dynamic";
import { Calendar, Check, Flag, Mail, MapPin, MessageCircle, Minus, Phone, Globe, ShieldQuestion, Info } from "lucide-react";
import { Breadcrumb } from "./PageHeader";
import { Gallery } from "./Gallery";
import { SaveButton } from "./SaveButton";
import { ShareButton } from "./ShareButton";
import { EnquiryForm } from "./EnquiryForm";
import { SaPanel } from "./SaPanel";
import { ApplyForm } from "./ApplyForm";
import { ResidenceCard } from "./ResidenceCard";
import { zar } from "./ResidenceCardView";
import type { MapInstitution } from "./ResidenceMap";
import { AMENITY_KEYS, ROOM_TYPES, STATUS_INFO, type Residence } from "@/lib/types";
import { cityName, distanceToInstitution, getInstitution, lowestPrice, provinceName, similarResidences } from "@/lib/repo";
import { directionsUrl, formatKm } from "@/lib/geo";
import { waLink } from "@/server/validate";
import { ChatWithHost, ResidenceCommunity } from "./ResidenceCommunity";
import { TrackView } from "./RecentlyViewed";

const ResidenceMap = dynamic(() => import("./ResidenceMap").then((m) => m.ResidenceMap), {
  loading: () => <div className="skeleton h-80 w-full sm:h-96" aria-hidden />,
});

const fmtDate = (d: string) => new Date(d.length === 10 ? d + "T00:00:00" : d).toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" });

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28 border-t border-line pt-8"><h2 id={`${id}-h`} className="text-xl font-extrabold text-navy-900">{title}</h2><div className="mt-4">{children}</div></section>;
}
const NotSupplied = ({ what }: { what: string }) => <p className="text-sm italic text-muted">{what} not supplied by the provider.</p>;

/**
 * Full public listing layout. Also used for the provider "preview" and the admin review so all three always match.
 * mode: "public" (live page) | "preview" (provider/admin, contact disabled unless published).
 */
export function ResidenceView({ r, mode = "public", userName = "", userEmail = "", chatNotice }: { r: Residence; mode?: "public" | "preview"; userName?: string; userEmail?: string; chatNotice?: string }) {
  const live = r.status === "published";
  const rooms = [...r.rooms].sort((a, b) => a.priceFrom - b.priceFrom);
  const price = lowestPrice(r);
  const hasCoords = r.lat != null && r.lng != null;

  const insts = r.nearbyInstitutionSlugs.map((s) => ({ inst: getInstitution(s), d: distanceToInstitution(r, s) })).filter((x) => x.inst);
  const mapInsts: MapInstitution[] = insts.flatMap(({ inst, d }) => {
    if (!d || !inst) return [];
    const c = inst.campuses.find((cp) => cp.name === d.campus)!;
    return [{ name: inst.shortName ?? inst.name, campus: d.campus, lat: c.lat, lng: c.lng, verified: d.verified, km: d.km }];
  });
  const stated = AMENITY_KEYS.filter(([k]) => r.amenities[k] === true);
  const statedNot = AMENITY_KEYS.filter(([k]) => r.amenities[k] === false);
  const similar = mode === "public" ? similarResidences(r) : [];
  const { phone, whatsapp, email, website } = r.contact;
  const hasContact = !!(phone || whatsapp || email || website);
  const location = [r.suburb, cityName(r.citySlug), provinceName(r.provinceSlug)].filter(Boolean).join(", ");

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 lg:pb-16">
      {mode === "public" && <TrackView slug={r.slug} name={r.name} location={location} price={lowestPrice(r)} image={r.images[0]?.url ?? null} />}
      {mode === "preview" && (
        <p role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-royal-50 p-3 text-sm font-semibold text-navy-900"><Info size={16} aria-hidden /> Preview: this is how the listing will appear to students. Status: {r.status}.</p>
      )}
      {mode === "public" && <Breadcrumb items={[{ label: "Home", href: "/" }, { label: provinceName(r.provinceSlug), href: `/provinces/${r.provinceSlug}` }, { label: cityName(r.citySlug), href: `/cities/${r.citySlug}` }, { label: r.name }]} />}

      <header className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          {r.isDemo && <span className="mb-2 inline-block rounded-full bg-navy-900 px-3 py-1 text-xs font-bold text-white">Demo listing: not a real residence</span>}
          <h1 className="text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">{r.name}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-muted"><MapPin size={16} aria-hidden /> {location}{r.locationPrecision === "approximate" && hasCoords ? " · approximate location" : ""}</p>
          <p className="mt-3">
            {price > 0 ? (<><span className="text-sm text-muted">From </span><span className="text-3xl font-extrabold text-navy-900">{zar.format(price)}</span><span className="text-muted"> per month</span></>) : <span className="text-muted">Price to be confirmed</span>}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-royal-700"><Calendar size={15} aria-hidden /> {r.availableFrom ? `Available from ${fmtDate(r.availableFrom)}` : "Availability: ask the provider"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SaveButton id={r.id} name={r.name} large />
          <ShareButton title={r.name} />
          {mode === "public" && <Link href={`/report?listing=${r.slug}`} className="btn btn-outline !min-h-11"><Flag size={16} aria-hidden /> Report</Link>}
          <a href="#contact" className="btn btn-accent">Contact residence</a>
        </div>
      </header>

      <div className="mt-6"><Gallery images={r.images} name={r.name} /></div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-10">
          <Section id="overview" title="Overview">
            {r.description ? <p className="whitespace-pre-line leading-relaxed text-ink">{r.description}</p> : <NotSupplied what="A description was" />}
            {r.accommodationType && <p className="mt-3 text-sm text-muted">Accommodation type: <b className="text-navy-900">{r.accommodationType}</b></p>}
          </Section>

          <Section id="rooms" title="Room options and pricing">
            {rooms.length ? (
              <div className="overflow-x-auto rounded-2xl border border-line">
                <table className="w-full min-w-[28rem] text-left text-sm">
                  <caption className="sr-only">Room options and monthly prices</caption>
                  <thead className="bg-surface text-navy-900"><tr><th scope="col" className="p-3">Room</th><th scope="col" className="p-3">Sharing</th><th scope="col" className="p-3 text-right">Price per month</th></tr></thead>
                  <tbody>{rooms.map((x) => (
                    <tr key={x.id ?? x.label} className="border-t border-line"><th scope="row" className="p-3 font-semibold">{x.label}</th>
                      <td className="p-3 text-muted">{x.occupancy ? `${x.occupancy} ${x.occupancy === 1 ? "person" : "people"}` : ROOM_TYPES.find(([k]) => k === x.type)?.[1]}</td>
                      <td className="p-3 text-right font-bold">{zar.format(x.priceFrom)}</td></tr>))}</tbody>
                </table>
              </div>
            ) : <NotSupplied what="Room options were" />}
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-xl bg-surface p-3"><dt className="font-bold text-navy-900">Deposit</dt><dd className="text-muted">{r.depositZar != null ? zar.format(r.depositZar) : "Not supplied. Ask the provider."}</dd></div>
              <div className="rounded-xl bg-surface p-3"><dt className="font-bold text-navy-900">Utilities</dt><dd className="text-muted">{r.utilitiesIncluded == null ? "Not stated" : r.utilitiesIncluded ? "Included in the rent" : "Not included in the rent"}</dd></div>
              {r.inclusions && <div className="rounded-xl bg-surface p-3 sm:col-span-2"><dt className="font-bold text-navy-900">What the rent includes</dt><dd className="whitespace-pre-line text-muted">{r.inclusions}</dd></div>}
              {r.otherCosts && <div className="rounded-xl bg-surface p-3 sm:col-span-2"><dt className="font-bold text-navy-900">Other costs</dt><dd className="whitespace-pre-line text-muted">{r.otherCosts}</dd></div>}
            </dl>
          </Section>

          {r.sa && <Section id="sa" title="NSFAS, utilities and commute"><SaPanel sa={r.sa} depositZar={r.depositZar} isDemo={r.isDemo} /></Section>}

          <Section id="facilities" title="Amenities and facilities">
            {stated.length ? (
              <ul className="grid gap-2 sm:grid-cols-2">{stated.map(([k, l]) => <li key={k} className="flex items-center gap-2 text-sm"><Check size={16} aria-hidden className="text-emerald-700" /> {l}</li>)}</ul>
            ) : <NotSupplied what="Facilities were" />}
            {r.bathroom && <p className="mt-3 text-sm text-muted">Bathroom: <b className="text-navy-900">{r.bathroom === "private" ? "Private" : "Shared"}</b></p>}
            {statedNot.length > 0 && <p className="mt-3 flex flex-wrap items-center gap-x-3 text-sm text-muted"><Minus size={14} aria-hidden /> Provider states not available: {statedNot.map(([, l]) => l).join(", ")}</p>}
            <p className="mt-3 text-xs text-muted">Facilities are listed only when the provider has stated them. Security and accessibility details are supplied by the provider and are not verified by MyRoomza.</p>
          </Section>

          <Section id="rules" title="Rules, requirements and move-in">
            <div className="space-y-3 text-sm">
              <div><h3 className="font-bold text-navy-900">House rules</h3>{r.rules ? <p className="whitespace-pre-line text-muted">{r.rules}</p> : <NotSupplied what="Rules were" />}</div>
              <div><h3 className="font-bold text-navy-900">Application requirements</h3>{r.requirements ? <p className="whitespace-pre-line text-muted">{r.requirements}</p> : <NotSupplied what="Requirements were" />}</div>
              <div><h3 className="font-bold text-navy-900">Move-in</h3><p className="text-muted">{r.availableFrom ? `From ${fmtDate(r.availableFrom)}.` : "Not supplied. Ask the provider."}</p></div>
            </div>
          </Section>

          <Section id="location" title="Location and nearby institutions">
            {hasCoords ? (
              <>
                <ResidenceMap name={r.name} area={r.generalArea ?? location} lat={r.lat!} lng={r.lng!} approximate={r.locationPrecision === "approximate"} institutions={mapInsts} />
                <div className="mt-3 space-y-2 text-sm">
                  <p className="text-ink"><b>{r.generalArea ?? location}.</b> {r.locationPrecision === "approximate" ? "The provider shares only an approximate area. The exact address is given on enquiry." : "Exact pin supplied by the provider."}</p>
                  {insts.length > 0 ? (
                    <ul className="space-y-1">{insts.map(({ inst, d }) => (
                      <li key={inst!.slug}><Link className="font-semibold text-royal-700 underline" href={`/universities/${inst!.slug}`}>{inst!.name}</Link>
                        {d ? <span className="text-muted"> · about {formatKm(d.km)} straight-line from {d.campus}{d.verified ? "" : " (campus location approximate)"}. This is not walking or driving distance.</span> : <span className="text-muted"> · distance unavailable</span>}</li>))}</ul>
                  ) : <p className="text-muted">No nearby institution has been linked to this listing.</p>}
                  <a href={directionsUrl(r.lat!, r.lng!)} target="_blank" rel="noopener noreferrer" className="btn btn-outline mt-1">Open directions in Maps</a>
                  {r.locationPrecision === "approximate" && <p className="text-xs text-muted">Directions use the approximate point shown, not the exact address.</p>}
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-line bg-surface p-6 text-sm text-muted">
                <p className="flex items-center gap-2 font-bold text-navy-900"><MapPin size={16} aria-hidden /> No confirmed map location</p>
                <p className="mt-1">The provider has not supplied coordinates, so we cannot show this listing on a map. General area: {location || "not supplied"}.</p>
              </div>
            )}
          </Section>

          {mode === "public" && live && (
            <Section id="reviews" title="Reviews and ratings">
              <ResidenceCommunity residenceId={r.id} slug={r.slug} isDemo={r.isDemo} providerUserId={r.providerUserId ?? null} />
            </Section>
          )}

          <Section id="trust" title="Listing information">
            <ul className="space-y-2 text-sm">
              <li className="flex gap-2"><ShieldQuestion size={18} aria-hidden className="mt-0.5 shrink-0 text-royal-600" /><span><b>Not verified by MyRoomza.</b> We have not verified this provider or visited this property. Always view before paying and never pay deposits to anyone you can&apos;t confirm.</span></li>
              <li><b>Status:</b> {r.status}. {STATUS_INFO[r.status]}</li>
              <li><b>Last updated:</b> {fmtDate(r.updatedAt)}</li>
              {mode === "public" && <li><Link href={`/report?listing=${r.slug}`} className="font-semibold text-royal-700 underline">Report inaccurate information or a suspicious listing</Link> · <Link href="/safety" className="font-semibold text-royal-700 underline">Safety guidance</Link></li>}
            </ul>
          </Section>
        </div>

        <aside id="contact" className="scroll-mt-28 lg:sticky lg:top-24 lg:self-start" aria-labelledby="contact-h">
          <div className="card space-y-4 p-5">
            <h2 id="contact-h" className="text-lg font-extrabold text-navy-900">Contact this residence</h2>
            {r.isDemo ? (
              <div className="space-y-3"><p className="rounded-xl bg-surface p-3 text-sm text-muted">This is a demo listing. It has no provider and cannot receive enquiries.</p>{mode === "public" && <Link href="/demo-chat" className="btn btn-primary w-full"><MessageCircle size={18} aria-hidden /> Try the demo chat</Link>}</div>
            ) : !live ? (
              <p className="rounded-xl bg-surface p-3 text-sm text-muted">Contact options become active once this listing is published.</p>
            ) : (
              <>
                {hasContact ? (
                  <ul className="space-y-2">
                    {phone && <li><a className="btn btn-outline w-full justify-start" href={`tel:${phone}`}><Phone size={18} aria-hidden /> Call {phone}</a></li>}
                    {whatsapp && <li><a className="btn btn-outline w-full justify-start" href={waLink(whatsapp)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden /> WhatsApp</a></li>}
                    {email && <li><a className="btn btn-outline w-full justify-start" href={`mailto:${email}`}><Mail size={18} aria-hidden /> Email provider</a></li>}
                    {website && <li><a className="btn btn-outline w-full justify-start" href={website} target="_blank" rel="noopener noreferrer nofollow"><Globe size={18} aria-hidden /> Provider website</a></li>}
                  </ul>
                ) : <p className="text-sm text-muted">The provider has not added direct contact details. Use the enquiry form below.</p>}
                {mode === "public" && <ChatWithHost residenceId={r.id} isDemo={r.isDemo} hasHost={!!r.providerUserId} notice={chatNotice} />}
                {mode === "public" && <ApplyForm residenceId={r.id} signedIn={!!userEmail} slug={r.slug} defaultName={userName} defaultEmail={userEmail} />}
                <div className="border-t border-line pt-4"><h3 className="mb-2 font-bold text-navy-900">Send an enquiry</h3>
                  {mode === "public" ? <EnquiryForm residenceId={r.id} residenceName={r.name} defaultName={userName} defaultEmail={userEmail} /> : <p className="text-sm text-muted">The enquiry form is shown here on the live listing.</p>}</div>
              </>
            )}
          </div>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="mt-14 border-t border-line pt-8" aria-labelledby="sim-h">
          <h2 id="sim-h" className="text-xl font-extrabold text-navy-900">Similar residences nearby</h2>
          <p className="text-sm text-muted">Based on shared city and linked institutions.</p>
          <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{similar.map((s) => <li key={s.id}><ResidenceCard r={s} /></li>)}</ul>
        </section>
      )}

      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 border-t border-line bg-white/95 p-3 backdrop-blur lg:hidden">
        <a href="#contact" className="btn btn-accent w-full">Contact residence</a>
      </div>
    </div>
  );
}
