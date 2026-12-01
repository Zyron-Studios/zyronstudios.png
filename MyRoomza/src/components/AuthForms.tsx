"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Check, Field, FormMessage, Honeypot, Select, SubmitButton, StickyForm } from "./forms";
import { changePasswordAction, forgotPasswordAction, registerAction, resetPasswordAction, signInAction, updateProfileAction } from "@/app/actions/auth";
import type { ActionState } from "@/server/validate";

const init: ActionState = {};

export function SignInForm({ next }: { next: string }) {
  const [s, action] = useActionState(signInAction, init);
  return (
    <StickyForm state={s} action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage state={s} />
      <Field label="Email" name="email" type="email" autoComplete="email" required error={s.fieldErrors?.email} />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required error={s.fieldErrors?.password} />
      <SubmitButton className="btn btn-primary w-full" pendingLabel="Signing in…">Sign in</SubmitButton>
      <p className="text-center text-sm"><Link href="/forgot-password" className="font-semibold text-royal-700 underline">Forgot your password?</Link></p>
    </StickyForm>
  );
}

export function RegisterForm({ next, defaultRole, refCode = "" }: { next: string; defaultRole: "student" | "provider"; refCode?: string }) {
  const [s, action] = useActionState(registerAction, init);
  const e = s.fieldErrors ?? {};
  return (
    <StickyForm state={s} action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="ref" value={refCode} />
      <Honeypot />
      <FormMessage state={s} />
      <Select label="I am a" name="role" defaultValue={defaultRole}>
        <option value="student">Student looking for accommodation</option>
        <option value="provider">Residence owner / provider</option>
      </Select>
      <Field label="Full name" name="name" autoComplete="name" required error={e.name} />
      <Field label="Email" name="email" type="email" autoComplete="email" required error={e.email} />
      <Field label="Password" name="password" type="password" autoComplete="new-password" required error={e.password} hint="At least 10 characters, with a letter and a number." />
      <Check name="terms" error={e.terms} label={<>I accept the <Link className="font-semibold text-royal-700 underline" href="/legal/terms" target="_blank">Terms</Link> and have read the <Link className="font-semibold text-royal-700 underline" href="/legal/privacy" target="_blank">Privacy Policy</Link>.</>} />
      <SubmitButton className="btn btn-primary w-full" pendingLabel="Creating account…">Create account</SubmitButton>
    </StickyForm>
  );
}

export function ForgotForm() {
  const [s, action] = useActionState(forgotPasswordAction, init);
  return (
    <StickyForm state={s} action={action} className="space-y-4" noValidate>
      <FormMessage state={s} />
      <Field label="Email" name="email" type="email" autoComplete="email" required error={s.fieldErrors?.email} />
      <SubmitButton className="btn btn-primary w-full">Send reset link</SubmitButton>
    </StickyForm>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [s, action] = useActionState(resetPasswordAction, init);
  return (
    <StickyForm state={s} action={action} className="space-y-4" noValidate>
      <input type="hidden" name="token" value={token} />
      <FormMessage state={s} />
      <Field label="New password" name="password" type="password" autoComplete="new-password" required error={s.fieldErrors?.password} hint="At least 10 characters, with a letter and a number." />
      <SubmitButton className="btn btn-primary w-full">Set new password</SubmitButton>
    </StickyForm>
  );
}

export function ProfileForm({ name, role, institution, institutions }: { name: string; role: string; institution: string; institutions: { slug: string; name: string }[] }) {
  const [s, action] = useActionState(updateProfileAction, init);
  return (
    <StickyForm state={s} action={action} className="space-y-4" noValidate>
      <FormMessage state={s} />
      <Field label="Name" name="name" defaultValue={name} required error={s.fieldErrors?.name} autoComplete="name" />
      {role === "student" && (
        <>
          <Field label="Phone (optional)" name="phone" type="tel" autoComplete="tel" error={s.fieldErrors?.phone} />
          <Select label="My institution (optional)" name="institution" defaultValue={institution}>
            <option value="">Not specified</option>
            {institutions.map((i) => <option key={i.slug} value={i.slug}>{i.name}</option>)}
          </Select>
        </>
      )}
      <SubmitButton>Save profile</SubmitButton>
    </StickyForm>
  );
}

export function PasswordForm() {
  const [s, action] = useActionState(changePasswordAction, init);
  return (
    <StickyForm state={s} action={action} className="space-y-4" noValidate>
      <FormMessage state={s} />
      <Field label="Current password" name="current" type="password" autoComplete="current-password" required error={s.fieldErrors?.current} />
      <Field label="New password" name="password" type="password" autoComplete="new-password" required error={s.fieldErrors?.password} />
      <SubmitButton className="btn btn-outline">Change password</SubmitButton>
    </StickyForm>
  );
}
