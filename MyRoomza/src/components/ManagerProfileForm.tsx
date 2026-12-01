"use client";

import { useActionState } from "react";
import { saveManagerProfileAction } from "@/app/actions/manager";
import { Field, FormMessage, Select, StickyForm, SubmitButton, TextArea } from "./forms";
import type { ActionState } from "@/server/validate";

export function ManagerProfileForm({ entity, registrationNo, note }: { entity: string | null; registrationNo: string | null; note: string | null }) {
  const [state, action] = useActionState<ActionState, FormData>(saveManagerProfileAction, {});
  return (
    <StickyForm state={state} action={action} className="space-y-3">
      <Select label="You operate as" name="entity" defaultValue={entity ?? ""}><option value="">Not stated</option><option value="company">Company or close corporation</option><option value="individual">Individual landlord</option></Select>
      <Field label="Company (CIPC) registration number" name="registrationNo" defaultValue={registrationNo ?? ""} hint="Optional. Shown as declared by you, not verified by MyRoomza." />
      <TextArea label="Accreditation details" name="accreditationNote" defaultValue={note ?? ""} hint="For example the institutions that accredit your properties." />
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Saving…">Save profile</SubmitButton>
    </StickyForm>
  );
}
