import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth";
import { DEMO_HOST_ID, getConversationFor, getMessages, markRead, userRating } from "@/server/social";
import { ChatThread, HostReviewForm } from "@/components/community";
import { RatingSummaryLine } from "@/components/Stars";

export const metadata: Metadata = { title: "Conversation", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await requireUser(`/messages/${id}`);
  const conv = getConversationFor(id, u.id);
  if (!conv) notFound();
  const isHost = u.id === conv.providerUserId;
  const msgs = getMessages(id, u.id);
  markRead(id, u.id);
  const other = isHost ? conv.studentName : conv.providerName;
  const otherId = isHost ? conv.studentUserId : conv.providerUserId;
  const rating = userRating(otherId, isHost ? "host_to_student" : "student_to_host");
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link href="/messages" className="text-sm font-semibold text-royal-700 underline">All messages</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900"><Link href={`/u/${otherId}`} className="hover:underline">{other}</Link></h1>
          <p className="text-sm text-muted">About <Link className="font-semibold text-royal-700 underline" href={`/residences/${conv.residenceSlug}`}>{conv.residenceName}</Link></p>
        </div>
        <RatingSummaryLine display={rating.display} count={rating.count} isNew={rating.count === 0} />
      </div>
      {conv.providerUserId === DEMO_HOST_ID && (
        <p role="note" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-navy-900"><b>Demo chat.</b> The Sample Host answers automatically (try asking about price, deposit, viewing, Wi-Fi or NSFAS). Each message also triggers an email to the other side. Read them in the <Link className="font-semibold text-royal-700 underline" href="/demo-inbox">demo inbox</Link> when no email provider is set up.</p>
      )}
      <div className="mt-4"><ChatThread conversationId={id} meId={u.id} initial={msgs} /></div>
      <p className="mt-3 text-xs text-muted">Never pay a deposit before viewing the place and receiving a written lease. MyRoomza will never ask for your password in chat.</p>
      {isHost && (
        <details className="card mt-6 p-4">
          <summary className="cursor-pointer font-bold text-navy-900">Review this student</summary>
          <div className="mt-3"><HostReviewForm studentId={conv.studentUserId} residenceId={conv.residenceId} /></div>
        </details>
      )}
    </div>
  );
}
