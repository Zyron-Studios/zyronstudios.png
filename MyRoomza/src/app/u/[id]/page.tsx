import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { get } from "@/server/db";
import { getUser } from "@/server/auth";
import { Avatar } from "@/components/Avatar";
import { avatarUrl, getProfile } from "@/server/profile";
import { getInstitution } from "@/lib/repo";
import { getUserReviews, shortName, userRating } from "@/server/social";
import { RatingSummaryLine } from "@/components/Stars";
import { ReviewCard } from "@/components/ResidenceCommunity";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Profile", robots: { index: false, follow: false } };

export default async function PublicProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = get<{ id: string; name: string; role: string }>("SELECT id, name, role FROM users WHERE id = ? AND disabled_at IS NULL", id);
  if (!row || row.role === "admin") notFound();
  const viewer = await getUser();
  const isHost = row.role === "provider";
  const direction = isHost ? "student_to_host" : "host_to_student";
  const rating = userRating(id, direction);
  const reviews = getUserReviews(id, direction);
  const prof = getProfile(id, row.role as "student" | "provider");
  const inst = prof.institutionSlug ? getInstitution(prof.institutionSlug) : undefined;
  const joined = get<{ created_at: string }>("SELECT created_at FROM users WHERE id = ?", id)?.created_at;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={shortName(row.name)} url={avatarUrl(prof.avatarFile)} size={80} />
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-extrabold text-navy-900">{shortName(row.name)}</h1>
            <span className="rounded-full bg-royal-50 px-3 py-1 text-xs font-bold text-royal-700">{isHost ? "Host" : "Student"}</span>
          </div>
          <p className="mt-1 text-sm text-muted">{[inst?.name, prof.course, prof.yearOfStudy ? (prof.yearOfStudy === "postgrad" ? "Postgraduate" : `Year ${prof.yearOfStudy}`) : "", prof.city, joined ? `Member since ${new Date(joined).toLocaleDateString("en-ZA", { month: "long", year: "numeric" })}` : ""].filter(Boolean).join(" · ")}</p>
          {prof.showMarks && prof.averageMarks != null && <p className="mt-1 text-sm font-semibold text-navy-900">Average marks: {prof.averageMarks}%</p>}
        </div>
      </div>
      {prof.bio && <p className="mt-4 max-w-2xl whitespace-pre-line text-ink">{prof.bio}</p>}
      <div className="mt-2"><RatingSummaryLine display={rating.display} count={rating.count} isNew={rating.count === 0} /></div>
      <h2 className="mt-8 text-xl font-extrabold text-navy-900">{isHost ? "What students say" : "What hosts say"}</h2>
      {reviews.length === 0 ? <p className="mt-2 text-sm text-muted">No reviews yet.</p>
        : <ul className="mt-3 space-y-3">{reviews.map((rv) => <ReviewCard key={rv.id} rv={rv} signedIn={!!viewer} />)}</ul>}
    </div>
  );
}
