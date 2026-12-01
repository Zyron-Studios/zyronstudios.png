import "server-only";
import { run, now } from "./db";
import { site } from "@/config/site";

/**
 * Email integration point. Every message is recorded in `email_outbox`.
 * If EMAIL_API_KEY and EMAIL_FROM are set, it is sent through Resend's REST API (https://resend.com).
 * Otherwise it stays 'queued' (and is logged in development) so flows still work without a provider.
 * Swap `deliver` for another provider (SES, Postmark, SMTP) if preferred.
 */
export const emailConfigured = () => !!(process.env.EMAIL_API_KEY && process.env.EMAIL_FROM);

async function deliver(to: string, subject: string, text: string, html?: string): Promise<boolean> {
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.EMAIL_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, text, ...(html ? { html } : {}) }),
    });
    return res.ok;
  } catch { return false; }
}

export async function sendEmail(to: string, subject: string, text: string, html?: string) {
  const info = run("INSERT INTO email_outbox (to_email, subject, body, status, created_at) VALUES (?, ?, ?, 'queued', ?)", to, subject, text, now());
  if (emailConfigured()) {
    const ok = await deliver(to, subject, text, html);
    run("UPDATE email_outbox SET status = ? WHERE id = ?", ok ? "sent" : "failed", Number(info.lastInsertRowid));
  } else if (process.env.NODE_ENV !== "production") {
    console.log(`[email not configured] to=${to} subject="${subject}"\n${text}\n`);
  }
}

export const absoluteUrl = (path: string) => `${site.url}${path}`;

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Branded HTML email with a button that links straight to the page. Plain text is always sent alongside it. */
export function emailHtml(heading: string, bodyText: string, buttonLabel: string, url: string): string {
  const para = bodyText.split("\n").map((l) => esc(l)).join("<br>");
  return `<div style="font-family:Arial,Helvetica,sans-serif;background:#f5f8fc;padding:24px"><div style="max-width:520px;margin:auto;background:#fff;border-radius:16px;padding:28px;border:1px solid #dbe3f0">
<p style="margin:0 0 14px;font-size:20px;font-weight:700;color:#0b1f4b">My<span style="color:#e8590c">Roomza</span></p>
<h1 style="font-size:18px;color:#0b1f4b;margin:0 0 12px">${esc(heading)}</h1>
<p style="font-size:15px;line-height:1.6;color:#1f2933;margin:0 0 20px;">${para}</p>
<a href="${esc(url)}" style="display:inline-block;background:#2557d6;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">${esc(buttonLabel)}</a>
<p style="font-size:12px;color:#52606d;margin:20px 0 0">Button not working? Copy this link: ${esc(url)}<br>Never pay a deposit before viewing the place and getting a written lease.</p></div></div>`;
}
