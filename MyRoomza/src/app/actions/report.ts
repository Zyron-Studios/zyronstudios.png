"use server";

import { get, run, uid, now } from "@/server/db";
import { clientKey, rateLimit } from "@/server/auth";
import { isEmail, str, type ActionState } from "@/server/validate";
import { REPORT_REASONS } from "@/lib/reportReasons";

export async function reportListingAction(_: ActionState, fd: FormData): Promise<ActionState> {
  if (str(fd, "website_url")) return { ok: true, message: "Thanks." };
  if (!rateLimit(`report:${await clientKey()}`, 6, 3600)) return { error: "Too many reports from this device. Please try again later." };
  const reason = REPORT_REASONS.find(([k]) => k === str(fd, "reason", 30));
  const details = str(fd, "details", 2000), email = str(fd, "email", 254).toLowerCase();
  const fe: Record<string, string> = {};
  if (!reason) fe.reason = "Choose a reason.";
  if (details.length < 15) fe.details = "Please give a little more detail (at least 15 characters).";
  if (email && !isEmail(email)) fe.email = "Enter a valid email or leave it blank.";
  if (Object.keys(fe).length) return { fieldErrors: fe };
  const slug = str(fd, "listing", 80);
  const res = slug ? get<{ id: string }>("SELECT id FROM residences WHERE slug = ?", slug) : undefined;
  if (slug && !res) return { error: "That listing could not be found." };
  const stamp = now();
  run("INSERT INTO reports (id, residence_id, reporter_email, reason, details, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)", uid(), res?.id ?? null, email || null, reason![1], details, stamp, stamp);
  return { ok: true, message: "Thank you. Our team will review your report. If you share your email we may contact you for more information." };
}

/** General contact / complaint messages are stored with reports so administrators handle them in one place. */
export async function contactAction(_: ActionState, fd: FormData): Promise<ActionState> {
  if (str(fd, "website_url")) return { ok: true, message: "Thanks." };
  if (!rateLimit(`contact:${await clientKey()}`, 5, 3600)) return { error: "Too many messages from this device. Please try again later." };
  const name = str(fd, "name", 100), email = str(fd, "email", 254).toLowerCase(), message = str(fd, "message", 3000);
  const fe: Record<string, string> = {};
  if (name.length < 2) fe.name = "Enter your name.";
  if (!isEmail(email)) fe.email = "Enter a valid email address.";
  if (message.length < 15) fe.message = "Please write at least 15 characters.";
  if (Object.keys(fe).length) return { fieldErrors: fe };
  const stamp = now();
  run("INSERT INTO reports (id, residence_id, reporter_email, reason, details, created_at, updated_at) VALUES (?, NULL, ?, 'Contact message', ?, ?, ?)", uid(), email, `From: ${name}\n\n${message}`, stamp, stamp);
  return { ok: true, message: "Thanks, we've received your message and will reply by email." };
}
