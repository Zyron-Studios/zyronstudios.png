"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { FormMessage, Honeypot, SubmitButton } from "./forms";
import { Avatar } from "./Avatar";
import { saveProfileAction } from "@/app/actions/profile";
import type { ActionState } from "@/server/validate";

const init: ActionState = {};
export interface EditorValues {
  name: string; role: "student" | "provider" | "admin"; avatarUrl: string | null; bio: string; city: string;
  institution: string; course: string; yearOfStudy: string; averageMarks: string; showMarks: boolean;
}

/** Edit profile. Only the name is required; every other detail is optional and can be added later. */
export function ProfileEditor({ v, institutions }: { v: EditorValues; institutions: { slug: string; name: string }[] }) {
  const router = useRouter();
  const [s, action] = useActionState(saveProfileAction, init);
  const [avatar, setAvatar] = useState<{ file: string; url: string } | "remove" | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [bio, setBio] = useState(v.bio);
  const e = s.fieldErrors ?? {};
  const shownUrl = avatar === "remove" ? null : avatar ? avatar.url : v.avatarUrl;
  const student = v.role === "student";
  useEffect(() => { if (s.ok) router.refresh(); }, [s, router]);

  async function pick(f: File | undefined) {
    if (!f) return;
    setBusy(true); setErr("");
    try {
      const fd = new FormData(); fd.set("file", f);
      const res = await fetch("/api/review-images", { method: "POST", body: fd });
      const j = await res.json();
      if (!res.ok) setErr(j.error ?? "Upload failed."); else setAvatar({ file: j.file, url: j.url });
    } catch { setErr("Upload failed. Check your connection."); }
    setBusy(false);
  }
  const err1 = (k: string) => e[k] && <p className="mt-1 text-sm font-medium text-coral-700">{e[k]}</p>;

  return (
    <form action={action} className="space-y-6" noValidate>
      <Honeypot />
      <input type="hidden" name="avatarFile" value={avatar === "remove" ? "remove" : avatar ? avatar.file : "keep"} />
      <FormMessage state={s} />

      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={v.name} url={shownUrl} size={88} />
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <label className="btn btn-outline !min-h-10 cursor-pointer !px-4 text-sm">
              {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Camera size={16} aria-hidden />} {shownUrl ? "Change photo" : "Add a photo"}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(ev) => { void pick(ev.target.files?.[0]); ev.target.value = ""; }} />
            </label>
            {shownUrl && <button type="button" onClick={() => setAvatar("remove")} className="btn btn-outline !min-h-10 !px-3 text-sm"><Trash2 size={16} aria-hidden /> Remove</button>}
          </div>
          <p className="text-xs text-muted">JPG, PNG or WebP up to 4 MB. Click Save profile to keep your change.</p>
          {err && <p role="alert" className="text-sm font-medium text-coral-700">{err}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="pf-name" className="mb-1 block text-sm font-semibold text-navy-900">Full name <span className="font-normal text-muted">(required)</span></label>
        <input id="pf-name" name="name" defaultValue={v.name} required maxLength={80} className="field" aria-invalid={!!e.name} />
        {err1("name")}
      </div>

      <div>
        <label htmlFor="pf-bio" className="mb-1 block text-sm font-semibold text-navy-900">About you <span className="font-normal text-muted">(optional)</span></label>
        <textarea id="pf-bio" name="bio" value={bio} onChange={(ev) => setBio(ev.target.value)} maxLength={400} rows={4} className="field min-h-28 py-3"
          placeholder={student ? "e.g. Second-year IT student who likes quiet study spaces and cooking." : "e.g. I've been renting to students near campus for 8 years."} />
        <p className="mt-1 text-right text-xs text-muted">{bio.length}/400</p>
      </div>

      {student && (
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="sr-only">Study details</legend>
          <div className="sm:col-span-2">
            <label htmlFor="pf-inst" className="mb-1 block text-sm font-semibold text-navy-900">Where do you study? <span className="font-normal text-muted">(optional)</span></label>
            <select id="pf-inst" name="institution" defaultValue={v.institution} className="field">
              <option value="">Not added yet</option>
              {institutions.map((i) => <option key={i.slug} value={i.slug}>{i.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="pf-course" className="mb-1 block text-sm font-semibold text-navy-900">What are you studying? <span className="font-normal text-muted">(optional)</span></label>
            <input id="pf-course" name="course" defaultValue={v.course} maxLength={80} className="field" placeholder="e.g. Diploma in IT Software Development" />
          </div>
          <div>
            <label htmlFor="pf-year" className="mb-1 block text-sm font-semibold text-navy-900">Year of study <span className="font-normal text-muted">(optional)</span></label>
            <select id="pf-year" name="yearOfStudy" defaultValue={v.yearOfStudy} className="field" aria-invalid={!!e.yearOfStudy}>
              <option value="">Not added yet</option>
              {["1", "2", "3", "4", "5", "6"].map((y) => <option key={y} value={y}>Year {y}</option>)}
              <option value="postgrad">Postgraduate</option>
            </select>
            {err1("yearOfStudy")}
          </div>
          <div>
            <label htmlFor="pf-marks" className="mb-1 block text-sm font-semibold text-navy-900">Average marks, % <span className="font-normal text-muted">(optional)</span></label>
            <input id="pf-marks" name="averageMarks" defaultValue={v.averageMarks} inputMode="numeric" maxLength={3} className="field" placeholder="e.g. 68" aria-invalid={!!e.averageMarks} />
            {err1("averageMarks")}
          </div>
          <label className="flex items-center gap-2.5 self-end pb-3 text-sm text-ink">
            <input type="checkbox" name="showMarks" defaultChecked={v.showMarks} className="size-5 accent-royal-600" /> Show my marks on my public profile
          </label>
        </fieldset>
      )}

      <div>
        <label htmlFor="pf-city" className="mb-1 block text-sm font-semibold text-navy-900">City or area <span className="font-normal text-muted">(optional)</span></label>
        <input id="pf-city" name="city" defaultValue={v.city} maxLength={60} className="field" placeholder="e.g. Gqeberha" />
      </div>

      <SubmitButton className="btn btn-primary" pendingLabel="Saving…">Save profile</SubmitButton>
    </form>
  );
}
