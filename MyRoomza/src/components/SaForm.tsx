"use client";

import { useActionState, useState } from "react";
import { saveSaAction } from "@/app/actions/manager";
import { BACKUP_POWER, ELECTRICITY, FUNDING_TYPES, GENDER_POLICY, NSFAS_GRADES, SA_ROOM_KINDS, SECURITY, TRANSIT, WATER, WIFI, type SaInfo } from "@/lib/sa";
import { Field, FormMessage, Select, StickyForm, SubmitButton } from "./forms";
import type { ActionState } from "@/server/validate";

const Group = ({ title, children }: { title: string; children: React.ReactNode }) => <fieldset className="space-y-3 border-t border-line pt-4"><legend className="mb-1 text-sm font-extrabold text-navy-900">{title}</legend>{children}</fieldset>;
const Checks = ({ name, options, selected }: { name: string; options: readonly string[]; selected: string[] }) => (
  <div className="grid gap-2 sm:grid-cols-2">{options.map((o) => <label key={o} className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" name={name} value={o} defaultChecked={selected.includes(o)} className="size-5 accent-[var(--color-royal-600)]" />{o}</label>)}</div>
);
const Opts = ({ list }: { list: readonly string[] }) => <>{list.map((o) => <option key={o} value={o}>{o}</option>)}</>;

/** South African details for one property: NSFAS accreditation and top-up, utilities, backup power, commute, gender policy and room kinds. */
export function SaForm({ residenceId, sa, campuses }: { residenceId: string; sa: SaInfo | null; campuses: string[] }) {
  const [state, action] = useActionState<ActionState, FormData>(saveSaAction, {});
  const [accredited, setAccredited] = useState(sa?.nsfasAccredited ?? false);
  const fe = state.fieldErrors ?? {};
  return (
    <StickyForm state={state} action={action} className="space-y-4">
      <input type="hidden" name="residenceId" value={residenceId} />
      <Group title="Campus and commute">
        <Select label="Nearest campus" name="campus" defaultValue={sa?.campus ?? ""}><option value="">Not stated</option>{campuses.map((c) => <option key={c}>{c}</option>)}</Select>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Walking time (minutes)" name="walkingMinutes" type="number" min={0} max={240} defaultValue={sa?.walkingMinutes ?? ""} />
          <Field label="Distance (km)" name="distanceKm" type="number" step="0.1" min={0} defaultValue={sa?.distanceKm ?? ""} />
          <Field label="Nearest shuttle stop (m)" name="shuttleStopM" type="number" min={0} defaultValue={sa?.shuttleStopM ?? ""} />
        </div>
        <Select label="How students get to campus" name="transitMode" defaultValue={sa?.transitMode ?? ""}><option value="">Not stated</option><Opts list={TRANSIT} /></Select>
      </Group>
      <Group title="NSFAS and funding">
        <label className="flex min-h-9 items-center gap-2 text-sm font-semibold"><input type="checkbox" name="nsfasAccredited" checked={accredited} onChange={(e) => setAccredited(e.target.checked)} className="size-5 accent-[var(--color-royal-600)]" />This property is NSFAS-accredited</label>
        {accredited && (
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Accreditation number" name="nsfasNumber" defaultValue={sa?.nsfasNumber ?? ""} error={fe.nsfasNumber} hint="Saying you welcome NSFAS is not enough. Add the number." className="sm:col-span-2" />
            <Select label="Grade" name="nsfasGrade" defaultValue={sa?.nsfasGrade ?? ""}><option value="">Not stated</option>{NSFAS_GRADES.map((g) => <option key={g} value={g}>Grade {g}</option>)}</Select>
            <Field label="Monthly top-up (R)" name="nsfasTopUp" type="number" min={0} defaultValue={sa?.nsfasTopUp ?? ""} error={fe.nsfasTopUp} hint="0 if the NSFAS cap covers the full rent." />
          </div>
        )}
        <p className="text-sm font-semibold text-navy-900">Accepted funding</p>
        <Checks name="funding" options={FUNDING_TYPES} selected={sa?.fundingTypes ?? []} />
        <Field label="Deposit note" name="depositNote" defaultValue={sa?.depositNote ?? ""} placeholder="e.g. R0 on NSFAS-assigned leases, one month's rent for private leases" />
      </Group>
      <Group title="Utilities and power">
        <div className="grid gap-3 sm:grid-cols-2">
          <Select label="Wi-Fi" name="wifi" defaultValue={sa?.wifi ?? ""}><option value="">Not stated</option><Opts list={WIFI} /></Select>
          <Select label="Electricity" name="electricity" defaultValue={sa?.electricity ?? ""}><option value="">Not stated</option><Opts list={ELECTRICITY} /></Select>
          <Select label="Water" name="water" defaultValue={sa?.water ?? ""}><option value="">Not stated</option><Opts list={WATER} /></Select>
          <Select label="Backup power" name="backupPower" defaultValue={sa?.backupPower ?? ""}><option value="">Not stated</option><Opts list={BACKUP_POWER} /></Select>
        </div>
        <p className="text-sm font-semibold text-navy-900">Security</p>
        <Checks name="security" options={SECURITY} selected={sa?.security ?? []} />
      </Group>
      <Group title="Rooms and gender policy">
        <Select label="Gender policy" name="genderPolicy" defaultValue={sa?.genderPolicy ?? ""}><option value="">Not stated</option><Opts list={GENDER_POLICY} /></Select>
        <p className="text-sm font-semibold text-navy-900">Room types offered</p>
        <Checks name="roomKinds" options={SA_ROOM_KINDS} selected={sa?.roomKinds ?? []} />
      </Group>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Saving…">Save details</SubmitButton>
    </StickyForm>
  );
}
