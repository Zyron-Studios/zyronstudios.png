import type { Metadata } from "next";
import Link from "next/link";
import { Check, Circle, Eye } from "lucide-react";
import { requireUser } from "@/server/auth";
import { getInstitutions } from "@/lib/repo";
import { avatarUrl, completion, getProfile } from "@/server/profile";
import { getReviewsWrittenBy, getUserReviews, userRating } from "@/server/social";
import { Avatar } from "@/components/Avatar";
import { ProfileEditor } from "@/components/ProfileEditor";
import { RatingSummaryLine } from "@/components/Stars";
import { ReviewCard } from "@/components/ResidenceCommunity";

export const metadata: Metadata = { title: "My profile", robots: { index: false } };
export const dynamic = "force-dynamic";

const FIELD_ANCHOR: Record<string, string> = { avatar: "#pf-name", bio: "#pf-bio", institution: "#pf-inst", course: "#pf-course", year: "#pf-year", marks: "#pf-marks", city: "#pf-city" };

export default async function ProfilePage() {
  const u = await requireUser("/account/profile");
  const p = getProfile(u.id, u.role);
  const c = completion(u.role, p);
  const host = u.role === "provider";
  const direction = host ? "student_to_host" : "host_to_student";
  const rating = userRating(u.id, direction);
  const about = getUserReviews(u.id, direction);
  const written = getReviewsWrittenBy(u.id);
  const institutions = getInstitutions().map((i) => ({ slug: i.slug, name: i.name }));
  const instName = institutions.find((i) => i.slug === p.institutionSlug)?.name;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold text-navy-900">My profile</h1>
        <div className="flex flex-wrap gap-2">
          <Link href={`/u/${u.id}`} className="btn btn-outline !min-h-10 text-sm"><Eye size={16} aria-hidden /> View public profile</Link>
          <Link href="/account" className="btn btn-outline !min-h-10 text-sm">Account &amp; password</Link>
        </div>
      </div>

      <section className="card mt-6 p-5 sm:p-6" aria-labelledby="done-h">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={u.name} url={avatarUrl(p.avatarFile)} size={64} />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-lg font-extrabold text-navy-900">{u.name}</p>
            <p className="text-sm text-muted">{host ? "Host" : "Student"}{instName ? ` · ${instName}` : ""}{p.course ? ` · ${p.course}` : ""}</p>
            <div className="mt-1"><RatingSummaryLine display={rating.display} count={rating.count} isNew={rating.count === 0} /></div>
          </div>
        </div>
        <div className="mt-5">
          <div className="flex items-end justify-between"><h2 id="done-h" className="font-bold text-navy-900">Profile {c.percent}% complete</h2><span className="text-xs text-muted">Everything except your name is optional</span></div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-royal-50" role="progressbar" aria-valuenow={c.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Profile completion">
            <div className="h-full rounded-full bg-gradient-to-r from-royal-600 to-coral-600 transition-[width] duration-700" style={{ width: `${c.percent}%` }} />
          </div>
          <ul className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
            {c.items.map((i) => (
              <li key={i.key} className="flex items-center gap-2">
                {i.done ? <Check size={16} className="text-emerald-700" aria-hidden /> : <Circle size={16} className="text-slate-300" aria-hidden />}
                {i.done ? <span className="text-muted line-through">{i.label}</span> : <a href={FIELD_ANCHOR[i.key] ?? "#pf-name"} className="font-semibold text-royal-700 hover:underline">{i.label}</a>}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="card mt-6 p-5 sm:p-6" aria-labelledby="edit-h">
        <h2 id="edit-h" className="mb-4 text-lg font-bold text-navy-900">Edit your details</h2>
        <ProfileEditor institutions={institutions} v={{
          name: u.name, role: u.role, avatarUrl: avatarUrl(p.avatarFile), bio: p.bio, city: p.city, institution: p.institutionSlug ?? "",
          course: p.course, yearOfStudy: p.yearOfStudy, averageMarks: p.averageMarks != null ? String(p.averageMarks) : "", showMarks: p.showMarks,
        }} />
      </section>

      <section className="mt-8" aria-labelledby="about-h">
        <h2 id="about-h" className="text-xl font-extrabold text-navy-900">{host ? "Reviews from students" : "Reviews from hosts"} ({about.length})</h2>
        {about.length === 0 ? <p className="mt-2 text-sm text-muted">No reviews yet.</p>
          : <ul className="mt-3 space-y-3">{about.map((rv) => <ReviewCard key={rv.id} rv={rv} signedIn />)}</ul>}
      </section>

      <section className="mt-8" aria-labelledby="mine-h">
        <h2 id="mine-h" className="text-xl font-extrabold text-navy-900">Reviews you&apos;ve written ({written.length})</h2>
        {written.length === 0 ? <p className="mt-2 text-sm text-muted">Reviewing a host helps other students choose.</p>
          : <ul className="mt-3 space-y-3">{written.map((rv) => <ReviewCard key={rv.id} rv={rv} signedIn />)}</ul>}
      </section>
    </div>
  );
}
