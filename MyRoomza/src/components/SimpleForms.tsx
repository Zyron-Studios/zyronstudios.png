"use client";

import Link from "next/link";

import { useActionState } from "react";
import { Field, FormMessage, Honeypot, Select, SubmitButton, TextArea, StickyForm } from "./forms";
import { contactAction, reportListingAction } from "@/app/actions/report";
import { REPORT_REASONS } from "@/lib/reportReasons";
import type { ActionState } from "@/server/validate";

export function ContactForm() {
  const [s, action] = useActionState<ActionState, FormData>(contactAction, {});
  const e = s.fieldErrors ?? {};
  if (s.ok) return <FormMessage state={s} />;
  return (
    <StickyForm state={s} action={action} className="space-y-4" noValidate>
      <Honeypot /><FormMessage state={s} />
      <Field label="Your name" name="name" required autoComplete="name" error={e.name} />
      <Field label="Email" name="email" type="email" required autoComplete="email" error={e.email} />
      <TextArea label="Message" name="message" required maxLength={3000} error={e.message} />
      <p className="text-xs text-muted">We use your details only to reply. See the <Link className="underline" href="/legal/popia">POPIA notice</Link>.</p>
      <SubmitButton className="btn btn-primary w-full sm:w-auto" pendingLabel="Sending…">Send message</SubmitButton>
    </StickyForm>
  );
}

export function ReportForm({ listing, listingName }: { listing?: string; listingName?: string }) {
  const [s, action] = useActionState<ActionState, FormData>(reportListingAction, {});
  const e = s.fieldErrors ?? {};
  if (s.ok) return <FormMessage state={s} />;
  return (
    <StickyForm state={s} action={action} className="space-y-4" noValidate>
      <Honeypot /><FormMessage state={s} />
      {listing && <><input type="hidden" name="listing" value={listing} /><p className="rounded-xl bg-surface p-3 text-sm">Reporting: <b>{listingName}</b></p></>}
      <Select label="Reason" name="reason" required error={e.reason}><option value="">Choose…</option>{REPORT_REASONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
      <TextArea label="What's wrong?" name="details" required maxLength={2000} error={e.details} hint="Describe what you saw. Don't include passwords or bank details." />
      <Field label="Your email (optional)" name="email" type="email" error={e.email} hint="Only if you're happy for us to contact you about this report." />
      <SubmitButton className="btn btn-accent w-full sm:w-auto" pendingLabel="Sending…">Submit report</SubmitButton>
    </StickyForm>
  );
}
