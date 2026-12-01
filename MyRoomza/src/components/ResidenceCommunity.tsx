import Link from "next/link";
import Image from "next/image";
import { MessageCircle } from "lucide-react";
import { getUser } from "@/server/auth";
import { getResidenceReviews, residenceRating, shortName, type Review } from "@/server/social";
import { RatingSummaryLine, Stars } from "./Stars";
import { CommentForm, ReviewForm } from "./community";
import { startChatAction } from "@/app/actions/community";

const when = (d: string) => new Date(d).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" });

export function ReviewCard({ rv, signedIn }: { rv: Review; signedIn: boolean }) {
  return (
    <li className="rounded-2xl border border-line bg-white p-4 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-navy-900">{rv.authorUserId ? <Link href={`/u/${rv.authorUserId}`} className="hover:underline">{shortName(rv.authorName)}</Link> : shortName(rv.authorName)}</span>
          {rv.isDemo && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">Sample review</span>}
        </div>
        <span className="text-xs text-muted">{when(rv.createdAt)}</span>
      </div>
      <div className="mt-1"><Stars value={rv.rating} /><span className="sr-only">{rv.rating} out of 5</span></div>
      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink">{rv.body}</p>
      {rv.residenceName && rv.residenceSlug && <p className="mt-2 text-xs text-muted">About <Link className="font-semibold text-royal-700 underline" href={`/residences/${rv.residenceSlug}`}>{rv.residenceName}</Link></p>}
      {rv.comments.length > 0 && (
        <ul className="mt-3 space-y-2 border-l-2 border-royal-100 pl-3">
          {rv.comments.map((c) => (
            <li key={c.id} className="text-sm">
              <span className="font-semibold text-navy-900">{shortName(c.authorName)}</span>
              {c.isHost && <span className="ml-1.5 rounded-full bg-royal-100 px-1.5 py-0.5 text-[10px] font-bold text-royal-700">Host</span>}
              {c.isDemo && <span className="ml-1.5 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">Sample</span>}
              <span className="ml-2 text-xs text-muted">{when(c.createdAt)}</span>
              <p className="whitespace-pre-line text-ink">{c.body}</p>
              {c.imageUrl && <Image src={c.imageUrl} alt={`Photo added by ${shortName(c.authorName)}`} width={240} height={180} unoptimized className="mt-1 h-32 w-auto rounded-lg object-cover" />}
            </li>
          ))}
        </ul>
      )}
      {signedIn
        ? <details className="mt-3"><summary className="cursor-pointer text-sm font-semibold text-royal-700">Comment</summary><CommentForm reviewId={rv.id} /></details>
        : <p className="mt-3 text-xs text-muted"><Link className="font-semibold text-royal-700 underline" href="/sign-in">Sign in</Link> to comment.</p>}
    </li>
  );
}

/** Reviews of the host + chat entry point. Server component; only rendered on live public listings. */
export async function ResidenceCommunity({ residenceId, slug, isDemo, providerUserId }: { residenceId: string; slug: string; isDemo: boolean; providerUserId: string | null; chatNotice?: string }) {
  const user = await getUser();
  const reviews = getResidenceReviews(residenceId);
  const sum = residenceRating(residenceId);
  const real = reviews.filter((r) => !r.isDemo).length;
  const mine = user ? reviews.some((r) => r.authorUserId === user.id) : false;
  const canReview = !!user && user.role === "student" && !isDemo && !mine && user.id !== providerUserId;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <RatingSummaryLine display={sum.display} count={sum.count} isNew={sum.count === 0} />
        {real === 0 && sum.count > 0 && <span className="text-xs text-muted">Sample reviews only</span>}
      </div>
      {reviews.length === 0
        ? <p className="mt-3 text-sm text-muted">No reviews yet. Be the first to share your experience.</p>
        : <ul className="mt-4 space-y-3">{reviews.map((rv) => <ReviewCard key={rv.id} rv={rv} signedIn={!!user} />)}</ul>}
      <div className="mt-6 rounded-2xl bg-surface p-4">
        <h3 className="font-bold text-navy-900">Rate this host</h3>
        {isDemo ? <p className="mt-1 text-sm text-muted">Demo listings cannot be reviewed.</p>
          : !user ? <p className="mt-1 text-sm text-muted"><Link className="font-semibold text-royal-700 underline" href={`/sign-in?next=${encodeURIComponent(`/residences/${slug}`)}`}>Sign in</Link> as a student to leave a review.</p>
          : user.role !== "student" ? <p className="mt-1 text-sm text-muted">Only student accounts can review hosts.</p>
          : mine ? <p className="mt-1 text-sm text-muted">You have already reviewed this residence. Thank you!</p>
          : canReview ? <div className="mt-3"><ReviewForm residenceId={residenceId} /></div> : null}
      </div>
    </>
  );
}

export async function ChatWithHost({ residenceId, isDemo, hasHost, notice }: { residenceId: string; isDemo: boolean; hasHost: boolean; notice?: string }) {
  if (isDemo || !hasHost) return null;
  const user = await getUser();
  const msg = notice === "students-only" ? "Chat is for student accounts." : notice === "slow-down" ? "Please wait a little before starting more chats." : null;
  return (
    <div className="border-t border-line pt-4">
      <h3 className="mb-2 font-bold text-navy-900">Chat with the host</h3>
      {msg && <p role="alert" className="mb-2 text-sm font-medium text-coral-700">{msg}</p>}
      <form action={startChatAction}>
        <input type="hidden" name="residenceId" value={residenceId} />
        <button className="btn btn-primary w-full"><MessageCircle size={18} aria-hidden /> {user ? "Start a chat" : "Sign in to chat"}</button>
      </form>
      <p className="mt-2 text-xs text-muted">Chat inside MyRoomza. Never pay before viewing a place.</p>
    </div>
  );
}
