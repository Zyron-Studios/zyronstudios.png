"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ClipboardList } from "lucide-react";
import { applyAction } from "@/app/actions/manager";
import { Field, FormMessage, Honeypot, Select, StickyForm, SubmitButton } from "./forms";
import { SA_ROOM_KINDS } from "@/lib/sa";
import type { ActionState } from "@/server/validate";

/** "Apply for a bed": a structured application the residence manager screens in their dashboard. */
export function ApplyForm({ residenceId, signedIn, slug, defaultName, defaultEmail }: { residenceId: string; signedIn: boolean; slug: string; defaultName?: string; defaultEmail?: string }) {
  const [state, action] = useActionState<ActionState, FormData>(applyAction, {});
  const [funding, setFunding] = useState("NSFAS");
  return (
    <details className="group border-t border-line pt-4" data-testid="apply-form">
      <summary className="flex cursor-pointer list-none items-center gap-2 font-bold text-navy-900"><ClipboardList size={18} aria-hidden className="text-royal-600" /> Apply for a bed</summary>
      {!signedIn ? (
        <p className="mt-3 text-sm text-muted"><Link href={`/sign-in?next=/residences/${slug}`} className="font-semibold text-royal-700 underline">Sign in</Link> or <Link href="/register" className="font-semibold text-royal-700 underline">create an account</Link> to apply. The manager sees your details and funding so they can screen you faster.</p>
      ) : (
        <StickyForm state={state} action={action} className="mt-3 space-y-3">
          <input type="hidden" name="residenceId" value={residenceId} />
          <Honeypot />
          <Field label="Full name" name="fullName" defaultValue={defaultName} required error={state.fieldErrors?.fullName} />
          <Field label="Email" name="email" type="email" defaultValue={defaultEmail} required error={state.fieldErrors?.email} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Student number" name="studentNumber" />
            <Select label="Year of study" name="year"><option value="">Choose</option><option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>Senior</option><option>Postgrad</option></Select>
          </div>
          <Field label="Institution and campus" name="institution" placeholder="e.g. NMU, South Campus" />
          <Field label="Course" name="course" />
          <Select label="How are you funded?" name="funding" required value={funding} onChange={(e) => setFunding(e.target.value)} error={state.fieldErrors?.funding}>
            <option value="NSFAS">NSFAS</option><option value="Bursary">Private bursary</option><option value="Cash/Parent">Self / parent-funded</option>
          </Select>
          {funding === "NSFAS" && <Select label="NSFAS funding status" name="nsfasStatus"><option value="">Not sure</option><option>Confirmed Funded</option><option>Provisionally Funded</option><option>Appeal Pending</option></Select>}
          {funding === "Bursary" && <Field label="Bursary sponsor" name="sponsor" />}
          {funding === "Cash/Parent" && <Field label="Who will pay, and how?" name="affordability" hint="Optional. For example a parent paying by monthly debit order." />}
          <div className="grid grid-cols-2 gap-3">
            <Select label="Gender" name="gender"><option value="">Prefer not to say</option><option>Female</option><option>Male</option><option>Non-binary</option></Select>
            <Select label="Study style" name="studyStyle"><option value="">No preference</option><option>Quiet</option><option>Social</option></Select>
          </div>
          <Select label="Preferred room" name="preferredRoom"><option value="">Any</option>{SA_ROOM_KINDS.map((k) => <option key={k}>{k}</option>)}</Select>
          <Field label="Move-in date" name="moveIn" type="date" />
          <p className="text-xs text-muted">The manager will ask for your certified ID, proof of registration and proof of funding. Never send documents or money through a link you were not expecting.</p>
          <FormMessage state={state} />
          <SubmitButton className="btn btn-primary w-full" pendingLabel="Sending…">Send application</SubmitButton>
        </StickyForm>
      )}
    </details>
  );
}
