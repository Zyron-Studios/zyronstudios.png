import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { getUser } from "@/server/auth";
import { demoChatTarget } from "@/server/social";
import { startDemoChatAction } from "@/app/actions/community";
import { DemoChat } from "@/components/DemoChat";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Try the demo chat", description: "Try MyRoomza's chat with an automated sample host.", robots: { index: false } };

export default async function DemoChatPage({ searchParams }: { searchParams: Promise<{ note?: string }> }) {
  const [u, sp] = [await getUser(), await searchParams];
  const available = !!demoChatTarget();
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-4xl font-extrabold text-navy-900">Try the demo chat</h1>
      <p className="mt-2 text-muted">See how messaging works. This is an automated Sample Host, so you can try it right now without an account.</p>
      {sp.note === "students-only" && <p role="alert" className="mt-4 rounded-xl bg-coral-100 p-3 text-sm font-semibold text-coral-700">The saved demo chat is for student accounts.</p>}
      <div className="mt-6"><DemoChat /></div>

      <section className="card mt-6 p-5" aria-labelledby="full-h">
        <h2 id="full-h" className="text-lg font-bold text-navy-900">Want the full version with emails?</h2>
        <p className="mt-1 text-sm text-muted">Start a saved conversation in your account. It appears in your Messages, and every message sends an email with a link back to the chat.</p>
        <div className="mt-3">
          {u && u.role === "student" ? (
            <form action={startDemoChatAction}><button className="btn btn-primary" disabled={!available}><MessageCircle size={18} aria-hidden /> Start a saved demo chat</button></form>
          ) : u ? (
            <p className="text-sm text-muted">Saved demo chats are for student accounts.</p>
          ) : (
            <div className="flex flex-wrap gap-2"><Link href="/sign-in?next=%2Fdemo-chat" className="btn btn-primary">Log in</Link><Link href="/register?next=%2Fdemo-chat" className="btn btn-outline">Sign up free</Link></div>
          )}
          {u && <p className="mt-3 text-sm text-muted">No email provider yet? <Link href="/demo-inbox" className="font-semibold text-royal-700 underline">Open the demo inbox</Link> to read the emails it sends you.</p>}
          {u && !available && <p className="mt-2 text-sm text-coral-700">Unavailable because the sample data has been cleared.</p>}
        </div>
      </section>
    </div>
  );
}
