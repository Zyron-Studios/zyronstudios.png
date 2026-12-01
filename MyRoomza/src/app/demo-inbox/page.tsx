import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/server/auth";
import { all } from "@/server/db";
import { emailConfigured } from "@/server/email";

export const metadata: Metadata = { title: "Demo inbox", robots: { index: false } };
export const dynamic = "force-dynamic";

const URL_RE = /(https?:\/\/[^\s"<>]+)/g;
function Linkified({ text }: { text: string }) {
  return <>{text.split(URL_RE).map((part, i) => (i % 2 ? <a key={i} href={part} className="break-all font-semibold text-royal-700 underline">{part}</a> : <span key={i}>{part}</span>))}</>;
}

/** A stand-in mailbox for local use: shows the emails the site "sent" to your address when no email provider is configured. */
export default async function DemoInboxPage() {
  const u = await requireUser("/demo-inbox");
  const live = emailConfigured();
  const rows = live ? [] : all<{ id: number; to_email: string; subject: string; body: string; created_at: string }>(
    u.role === "admin" ? "SELECT * FROM email_outbox ORDER BY id DESC LIMIT 50" : "SELECT * FROM email_outbox WHERE to_email = ? ORDER BY id DESC LIMIT 50", ...(u.role === "admin" ? [] : [u.email]));
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold text-navy-900">Demo inbox</h1>
      <p className="mt-1 text-muted">{live ? "Emails are being sent to real inboxes, so none are kept here." : `Emails the site sent to ${u.role === "admin" ? "anyone" : u.email} while no email provider is set up. Links in them work.`}</p>
      {rows.length === 0 ? (
        <div className="card mt-6 p-8 text-center"><p className="font-semibold text-navy-900">No emails yet</p><p className="text-sm text-muted">Send a message in a chat and the email will appear here.</p><Link href="/demo-chat" className="btn btn-primary mt-4">Try the demo chat</Link></div>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((m) => (
            <li key={m.id}>
              <details className="card p-4" open={rows[0].id === m.id}>
                <summary className="cursor-pointer"><span className="font-bold text-navy-900">{m.subject}</span><span className="ml-2 text-xs text-muted">{new Date(m.created_at).toLocaleString("en-ZA")}{u.role === "admin" ? ` · to ${m.to_email}` : ""}</span></summary>
                <p className="mt-3 whitespace-pre-line text-sm text-ink"><Linkified text={m.body} /></p>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
