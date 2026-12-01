"use client";

import Link from "next/link";

import { useActionState, useState } from "react";
import { Field, FormMessage, Honeypot, SubmitButton, TextArea, StickyForm } from "./forms";
import { sendEnquiryAction } from "@/app/actions/enquiry";
import type { ActionState } from "@/server/validate";

export function EnquiryForm({ residenceId, residenceName, defaultName = "", defaultEmail = "" }: { residenceId: string; residenceName: string; defaultName?: string; defaultEmail?: string }) {
  const [s, action] = useActionState<ActionState, FormData>(sendEnquiryAction, {});
  const [openedAt] = useState(() => Date.now());
  const e = s.fieldErrors ?? {};
  if (s.ok) return <div role="status" className="rounded-2xl bg-emerald-50 p-5 text-sm text-emerald-900"><p className="font-bold">Enquiry sent</p><p className="mt-1">{s.message}</p></div>;
  return (
    <StickyForm state={s} action={action} className="space-y-3" noValidate aria-label={`Enquire about ${residenceName}`}>
      <input type="hidden" name="residenceId" value={residenceId} />
      <input type="hidden" name="openedAt" value={openedAt} />
      <Honeypot />
      <FormMessage state={s} />
      <Field label="Your name" name="name" autoComplete="name" required defaultValue={defaultName} error={e.name} />
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={defaultEmail} error={e.email} />
      <Field label="Phone (optional)" name="phone" type="tel" autoComplete="tel" error={e.phone} />
      <TextArea label="Message" name="message" required maxLength={1500} error={e.message} defaultValue={`Hi, I'm interested in ${residenceName}. Is it still available?`} />
      <p className="text-xs text-muted">We send your name, email, phone and message to this provider so they can reply. We don&apos;t publish them. See our <Link className="underline" href="/legal/popia">POPIA notice</Link>.</p>
      <SubmitButton className="btn btn-accent w-full" pendingLabel="Sending…">Send enquiry</SubmitButton>
    </StickyForm>
  );
}
