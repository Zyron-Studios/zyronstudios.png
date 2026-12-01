"use client";

import { useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import type { ActionState } from "@/server/validate";

type Common = { label: string; name: string; error?: string; hint?: string; required?: boolean };

export function Field({ label, name, error, hint, required, className = "", ...rest }: Common & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = `f-${name}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-navy-900">{label}{required && <span aria-hidden className="text-coral-600"> *</span>}</label>
      <input id={id} name={name} required={required} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined} className="field" {...rest} />
      {hint && !error && <p id={`${id}-h`} className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p id={`${id}-e`} className="mt-1 flex items-center gap-1 text-sm font-medium text-coral-700"><AlertCircle size={14} aria-hidden /> {error}</p>}
    </div>
  );
}

export function TextArea({ label, name, error, hint, required, className = "", ...rest }: Common & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = `f-${name}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-navy-900">{label}{required && <span aria-hidden className="text-coral-600"> *</span>}</label>
      <textarea id={id} name={name} required={required} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined} className="field min-h-28 py-3" {...rest} />
      {hint && !error && <p id={`${id}-h`} className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p id={`${id}-e`} className="mt-1 flex items-center gap-1 text-sm font-medium text-coral-700"><AlertCircle size={14} aria-hidden /> {error}</p>}
    </div>
  );
}

export function Select({ label, name, error, required, className = "", children, ...rest }: Common & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const id = `f-${name}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-navy-900">{label}{required && <span aria-hidden className="text-coral-600"> *</span>}</label>
      <select id={id} name={name} required={required} aria-invalid={!!error} className="field" {...rest}>{children}</select>
      {error && <p className="mt-1 flex items-center gap-1 text-sm font-medium text-coral-700"><AlertCircle size={14} aria-hidden /> {error}</p>}
    </div>
  );
}

export function Check({ label, name, error, ...rest }: { label: React.ReactNode; name: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" name={name} className="mt-0.5 size-5 shrink-0 accent-[var(--color-royal-600)]" aria-invalid={!!error} {...rest} /><span>{label}</span></label>
      {error && <p className="mt-1 flex items-center gap-1 text-sm font-medium text-coral-700"><AlertCircle size={14} aria-hidden /> {error}</p>}
    </div>
  );
}

export function SubmitButton({ children, className = "btn btn-primary", pendingLabel = "Working…" }: { children: React.ReactNode; className?: string; pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-disabled={pending} className={`${className} disabled:opacity-70`}>
      {pending ? <><Loader2 size={18} className="animate-spin" aria-hidden /> {pendingLabel}</> : children}
    </button>
  );
}

type FormEl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/**
 * React 19 resets uncontrolled fields after a server action finishes. That would wipe what a user typed whenever
 * validation fails, so this wrapper snapshots values on submit and restores them if the action returned an error.
 */
export function StickyForm({ state, action, children, ...rest }: { state: ActionState; action: (fd: FormData) => void } & Omit<React.FormHTMLAttributes<HTMLFormElement>, "action">) {
  const ref = useRef<HTMLFormElement>(null);
  const saved = useRef<(string | boolean)[]>([]);
  useEffect(() => {
    const form = ref.current;
    if (!form || !(state.error || state.fieldErrors)) return;
    Array.from(form.elements).forEach((el, i) => {
      const f = el as FormEl;
      if (!("name" in f) || !f.name || saved.current[i] === undefined) return;
      if (f instanceof HTMLInputElement && (f.type === "checkbox" || f.type === "radio")) f.checked = saved.current[i] as boolean;
      else if (f.type !== "hidden" && f.type !== "file") f.value = saved.current[i] as string;
    });
  }, [state]);
  return (
    <form ref={ref} action={action} {...rest} onSubmit={(e) => {
      saved.current = Array.from(e.currentTarget.elements).map((el) => {
        const f = el as FormEl;
        return f instanceof HTMLInputElement && (f.type === "checkbox" || f.type === "radio") ? f.checked : f.value;
      });
    }}>{children}</form>
  );
}

/** Screen-reader friendly status/error banner. */
export function FormMessage({ state }: { state: ActionState }) {
  if (state.error) return <p role="alert" className="flex items-start gap-2 rounded-xl bg-coral-100 p-3 text-sm font-semibold text-coral-700"><AlertCircle size={18} aria-hidden className="mt-0.5 shrink-0" />{state.error}</p>;
  if (state.ok) return <p role="status" className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800"><CheckCircle2 size={18} aria-hidden className="mt-0.5 shrink-0" />{state.message ?? "Saved."}</p>;
  return null;
}

/** Hidden honeypot: real users never see or fill it; bots usually do. */
export function Honeypot() {
  return <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label>Leave this empty<input name="website_url" tabIndex={-1} autoComplete="off" /></label></div>;
}
