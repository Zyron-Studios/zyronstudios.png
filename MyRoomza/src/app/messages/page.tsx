import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { requireUser } from "@/server/auth";
import { listConversations } from "@/server/social";

export const metadata: Metadata = { title: "Messages", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  const u = await requireUser("/messages");
  const host = u.role !== "student";
  const list = listConversations(u.id, u.role);
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold text-navy-900">Messages</h1>
      <p className="mt-1 text-muted">{host ? "Your chats with students, newest first." : "Your chats with hosts."}</p>
      {list.length === 0 ? (
        <div className="card mt-6 p-8 text-center">
          <MessageCircle className="mx-auto text-royal-600" aria-hidden />
          <p className="mt-2 font-semibold text-navy-900">No conversations yet</p>
          <p className="text-sm text-muted">{host ? "Students who chat with you will show up here." : "Open a listing and choose Start a chat."}</p>
          {!host && <div className="mt-4 flex flex-wrap justify-center gap-2"><Link href="/accommodation" className="btn btn-primary">Find accommodation</Link><Link href="/demo-chat" className="btn btn-outline">Try the demo chat</Link></div>}
        </div>
      ) : (
        <ul className="mt-6 space-y-2">
          {list.map((c) => (
            <li key={c.id}>
              <Link href={`/messages/${c.id}`} className="card flex items-center justify-between gap-3 p-4 transition hover:shadow-lift">
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2 font-bold text-navy-900">{host ? c.studentName : c.providerName}</span>
                  <span className="block truncate text-xs text-muted">{c.residenceName}</span>
                  <span className="block truncate text-sm text-ink">{c.lastMessage ?? "No messages yet"}</span>
                </span>
                {c.unread > 0 && <span className="shrink-0 rounded-full bg-coral-600 px-2.5 py-1 text-xs font-bold text-white" aria-label={`${c.unread} unread`}>{c.unread}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
