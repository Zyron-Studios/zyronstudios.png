"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Check, Field, FormMessage, Select, SubmitButton, TextArea, StickyForm } from "./forms";
import { onboardingAction, saveStepAction, submitListingAction } from "@/app/actions/provider";
import { AMENITY_KEYS, PROVIDER_TYPES, ROOM_TYPES, type Residence } from "@/lib/types";
import type { ActionState } from "@/server/validate";
import dynamic from "next/dynamic";

const LocationPicker = dynamic(() => import("./LocationPicker").then((m) => m.LocationPicker), { ssr: false, loading: () => <div className="skeleton h-64" aria-hidden /> });

interface Opt { slug: string; name: string; group?: string }
const init: ActionState = {};

export function OnboardingForm({ defaults }: { defaults: { businessName: string; contactPerson: string; phone: string; providerType: string } }) {
  const [s, action] = useActionState(onboardingAction, init);
  const e = s.fieldErrors ?? {};
  return (
    <StickyForm state={s} action={action} className="space-y-4" noValidate>
      <FormMessage state={s} />
      <Field label="Business or trading name" name="businessName" required defaultValue={defaults.businessName} error={e.businessName} hint="Shown to students on your listings." />
      <Field label="Contact person" name="contactPerson" required defaultValue={defaults.contactPerson} error={e.contactPerson} autoComplete="name" />
      <Field label="Phone" name="phone" type="tel" required defaultValue={defaults.phone} error={e.phone} autoComplete="tel" hint="Used by MyRoomza to reach you about your listings. It is only shown publicly if you add it to a listing." />
      <Select label="Provider type" name="providerType" required defaultValue={defaults.providerType} error={e.providerType}>
        <option value="">Choose…</option>{PROVIDER_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
      </Select>
      <p className="rounded-xl bg-surface p-3 text-xs text-muted">We collect this information so we can review listings and contact you. We do not ask for identity documents or company registration at this stage. If a verification process is introduced later, we will explain what is needed and why.</p>
      <Check name="terms" error={e.terms} label={<>I accept the <Link className="font-semibold text-royal-700 underline" href="/legal/provider-agreement" target="_blank">Provider Agreement</Link> and <Link className="font-semibold text-royal-700 underline" href="/legal/listing-rules" target="_blank">Listing Rules</Link>.</>} />
      <SubmitButton className="btn btn-accent w-full">Save and continue</SubmitButton>
    </StickyForm>
  );
}

function useStep() {
  const [s, action] = useActionState(saveStepAction, init);
  return { s, action, e: s.fieldErrors ?? {} };
}
const Hidden = ({ id, step }: { id: string; step: number }) => <><input type="hidden" name="listingId" value={id} /><input type="hidden" name="step" value={step} /></>;
const Footer = ({ id, step }: { id: string; step: number }) => (
  <div className="flex flex-wrap justify-between gap-3 border-t border-line pt-4">
    {step > 1 ? <Link href={`/provider/listings/${id}/edit?step=${step - 1}`} className="btn btn-outline">Back</Link> : <span />}
    <SubmitButton pendingLabel="Saving…">Save and continue</SubmitButton>
  </div>
);

export function Step1({ r }: { r: Residence }) {
  const { s, action, e } = useStep();
  return (
    <StickyForm state={s} action={action} className="space-y-4" noValidate>
      <Hidden id={r.id} step={1} /><FormMessage state={s} />
      <Field label="Residence name" name="name" required defaultValue={r.name === "Untitled residence" ? "" : r.name} error={e.name} maxLength={100} />
      <Field label="Accommodation type" name="accommodationType" defaultValue={r.accommodationType ?? ""} placeholder="e.g. Student residence, Apartment block, House with rooms" maxLength={60} />
      <Select label="Provider type" name="providerType" defaultValue={r.providerType ?? ""}><option value="">Not specified</option>{PROVIDER_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
      <Field label="Short summary (optional)" name="summary" defaultValue={r.summary} maxLength={200} hint="One line shown in listings. Defaults to the start of the description." />
      <TextArea label="Description" name="description" required defaultValue={r.description} error={e.description} maxLength={4000} hint="Be accurate: describe the property, the rooms and the surroundings. Do not include phone numbers or email addresses here." />
      <Footer id={r.id} step={1} />
    </StickyForm>
  );
}

export function Step2({ r, provinces, cities, institutions }: { r: Residence; provinces: Opt[]; cities: Opt[]; institutions: Opt[] }) {
  const { s, action, e } = useStep();
  return (
    <StickyForm state={s} action={action} className="space-y-4" noValidate>
      <Hidden id={r.id} step={2} /><FormMessage state={s} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Province" name="province" required defaultValue={r.provinceSlug ?? ""} error={e.province}><option value="">Choose…</option>{provinces.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</Select>
        <Select label="City / town" name="city" required defaultValue={r.citySlug ?? ""} error={e.city}><option value="">Choose…</option>
          {provinces.map((p) => { const l = cities.filter((c) => c.group === p.slug); return l.length ? <optgroup key={p.slug} label={p.name}>{l.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</optgroup> : null; })}</Select>
        <Field label="Suburb" name="suburb" required defaultValue={r.suburb ?? ""} error={e.suburb} />
        <Field label="General area shown to students" name="generalArea" defaultValue={r.generalArea ?? ""} hint="e.g. “Hatfield, near Burnett Street”. Do not put your full street address here." />
      </div>
      <fieldset className="space-y-3 rounded-2xl border border-line p-4">
        <legend className="px-1 text-sm font-bold text-navy-900">Map location</legend>
        <LocationPicker lat={r.lat} lng={r.lng} />
        {e.lat && <p role="alert" className="text-sm font-medium text-coral-700">{e.lat}</p>}
        <div role="radiogroup" aria-label="Location precision" className="space-y-2 text-sm">
          <label className="flex items-start gap-2"><input type="radio" name="precision" value="approximate" defaultChecked={r.locationPrecision !== "exact"} className="mt-1" /><span><b>Show approximate area only</b> (recommended). Students see a circle, not your exact address.</span></label>
          <label className="flex items-start gap-2"><input type="radio" name="precision" value="exact" defaultChecked={r.locationPrecision === "exact"} className="mt-1" /><span><b>Show exact pin.</b> Only choose this if the building is public and you are comfortable sharing it.</span></label>
        </div>
      </fieldset>
      <fieldset className="rounded-2xl border border-line p-4">
        <legend className="px-1 text-sm font-bold text-navy-900">Nearby institutions</legend>
        <p className="mb-2 text-xs text-muted">Only select institutions that are genuinely close. Distances are calculated from your map pin.</p>
        <div className="grid max-h-56 gap-1.5 overflow-y-auto sm:grid-cols-2">
          {institutions.map((i) => <label key={i.slug} className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" name="institutions" value={i.slug} defaultChecked={r.nearbyInstitutionSlugs.includes(i.slug)} className="size-5 accent-[var(--color-royal-600)]" />{i.name}</label>)}
        </div>
      </fieldset>
      <Footer id={r.id} step={2} />
    </StickyForm>
  );
}

export function Step3({ r }: { r: Residence }) {
  const { s, action, e } = useStep();
  const rooms = [...r.rooms].sort((a, b) => a.priceFrom - b.priceFrom);
  return (
    <StickyForm state={s} action={action} className="space-y-5" noValidate>
      <Hidden id={r.id} step={3} /><FormMessage state={s} />
      <div className="space-y-3">
        {Array.from({ length: 5 }, (_, i) => {
          const x = rooms[i];
          return (
            <fieldset key={i} className="grid gap-3 rounded-2xl border border-line p-4 sm:grid-cols-[1.2fr_1.2fr_1fr_6rem]">
              <legend className="px-1 text-sm font-bold text-navy-900">Room option {i + 1}{i > 0 ? " (optional)" : ""}</legend>
              <Select label="Type" name={`roomType${i}`} defaultValue={x?.type ?? ""} error={e[`roomType${i}`]}><option value="">Choose…</option>{ROOM_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
              <Field label="Label (optional)" name={`label${i}`} defaultValue={x?.label ?? ""} maxLength={80} />
              <Field label="Price / month (R)" name={`price${i}`} inputMode="numeric" defaultValue={x?.priceFrom ?? ""} error={e[`price${i}`]} />
              <Field label="Occupants" name={`occ${i}`} inputMode="numeric" defaultValue={x?.occupancy ?? ""} />
            </fieldset>
          );
        })}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Deposit (R, optional)" name="deposit" inputMode="numeric" defaultValue={r.depositZar ?? ""} error={e.deposit} />
        <Field label="Available from (optional)" name="availableFrom" type="date" defaultValue={r.availableFrom ?? ""} error={e.availableFrom} />
        <Select label="Utilities included in rent?" name="utilities" defaultValue={r.utilitiesIncluded == null ? "" : r.utilitiesIncluded ? "yes" : "no"}><option value="">Not stated</option><option value="yes">Yes</option><option value="no">No</option></Select>
        <TextArea label="What the rent includes (optional)" name="inclusions" defaultValue={r.inclusions ?? ""} maxLength={500} className="sm:col-span-2" />
        <TextArea label="Other costs (optional)" name="otherCosts" defaultValue={r.otherCosts ?? ""} maxLength={500} className="sm:col-span-2" hint="e.g. application fee, key deposit, electricity top-ups." />
      </div>
      <Footer id={r.id} step={3} />
    </StickyForm>
  );
}

export function Step4({ r }: { r: Residence }) {
  const { s, action } = useStep();
  const v = (x: boolean | null) => (x === true ? "yes" : x === false ? "no" : "");
  return (
    <StickyForm state={s} action={action} className="space-y-4" noValidate>
      <Hidden id={r.id} step={4} /><FormMessage state={s} />
      <p className="text-sm text-muted">Choose “Not stated” if you are unsure. Students only see facilities you confirm. Security and accessibility details are shown as supplied by you.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {AMENITY_KEYS.map(([k, l]) => (
          <Select key={k} label={l} name={k} defaultValue={v(r.amenities[k])}><option value="">Not stated</option><option value="yes">Yes</option><option value="no">No</option></Select>
        ))}
        <Select label="Bathroom arrangement" name="bathroom" defaultValue={r.bathroom ?? ""}><option value="">Not stated</option><option value="private">Private</option><option value="shared">Shared</option></Select>
      </div>
      <Footer id={r.id} step={4} />
    </StickyForm>
  );
}

export function Step6({ r }: { r: Residence }) {
  const { s, action, e } = useStep();
  return (
    <StickyForm state={s} action={action} className="space-y-4" noValidate>
      <Hidden id={r.id} step={6} /><FormMessage state={s} />
      <p className="text-sm text-muted">These details are shown publicly on your listing. Add at least one.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Phone" name="phone" type="tel" defaultValue={r.contact.phone ?? ""} error={e.phone} />
        <Field label="WhatsApp number" name="whatsapp" type="tel" defaultValue={r.contact.whatsapp ?? ""} error={e.whatsapp} hint="Include the country code, e.g. +27…" />
        <Field label="Email" name="email" type="email" defaultValue={r.contact.email ?? ""} error={e.email} hint="Enquiries from students are also emailed here." />
        <Field label="Website (optional)" name="website" type="url" defaultValue={r.contact.website ?? ""} error={e.website} placeholder="https://" />
      </div>
      <TextArea label="Residence rules (optional)" name="rules" defaultValue={r.rules ?? ""} maxLength={2000} />
      <TextArea label="Application requirements (optional)" name="requirements" defaultValue={r.requirements ?? ""} maxLength={2000} />
      <Footer id={r.id} step={6} />
    </StickyForm>
  );
}

export function Step7Submit({ r, problems }: { r: Residence; problems: string[] }) {
  const [s, action] = useActionState(submitListingAction, init);
  const e = s.fieldErrors ?? {};
  return (
    <StickyForm state={s} action={action} className="space-y-4 rounded-2xl border border-line bg-white p-5" noValidate>
      <input type="hidden" name="listingId" value={r.id} />
      <h2 className="text-lg font-extrabold text-navy-900">Submit for review</h2>
      <FormMessage state={s} />
      {problems.length > 0 && <ul role="alert" className="list-inside list-disc rounded-xl bg-coral-100 p-3 text-sm font-semibold text-coral-700">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
      <Check name="accurate" error={e.accurate} label="I confirm the information, prices, availability and photos are accurate and I am entitled to advertise this accommodation." />
      <Check name="terms" error={e.terms} label={<>I accept the <Link className="font-semibold text-royal-700 underline" href="/legal/provider-agreement" target="_blank">Provider Agreement</Link> and <Link className="font-semibold text-royal-700 underline" href="/legal/listing-rules" target="_blank">Listing Rules</Link>.</>} />
      <SubmitButton className="btn btn-accent w-full sm:w-auto" pendingLabel="Submitting…">{r.status === "rejected" ? "Resubmit for review" : "Submit for review"}</SubmitButton>
    </StickyForm>
  );
}
