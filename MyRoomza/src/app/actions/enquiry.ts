"use server";

import { get, run, uid, now } from "@/server/db";
import { clientKey, getUser, rateLimit } from "@/server/auth";
import { sendEmail } from "@/server/email";
import { isEmail, normalisePhone, str, type ActionState } from "@/server/validate";

export async function sendEnquiryAction(_: ActionState, fd: FormData): Promise<ActionState> {
  if (str(fd, "website_url")) return { ok: true, message: "Thanks." }; // honeypot
  const opened = Number(str(fd, "openedAt", 20));
  if (!opened || Date.now() - opened < 2500) return { error: "That was very quick. Please check your message and try again." };

  const key = await clientKey();
  const name = str(fd, "name", 100), email = str(fd, "email", 254).toLowerCase(), phoneRaw = str(fd, "phone", 30), message = str(fd, "message", 1500);
  const fe: Record<string, string> = {};
  if (name.length < 2) fe.name = "Enter your name.";
  if (!isEmail(email)) fe.email = "Enter a valid email address.";
  const phone = phoneRaw ? normalisePhone(phoneRaw) : null;
  if (phoneRaw && !phone) fe.phone = "Enter a valid phone number.";
  if (message.length < 10) fe.message = "Please write at least 10 characters.";
  if (Object.keys(fe).length) return { fieldErrors: fe };

  if (!rateLimit(`enq:ip:${key}`, 8, 3600) || !rateLimit(`enq:email:${email}`, 5, 3600)) return { error: "You've sent several enquiries recently. Please try again later." };

  const r = get<{ id: string; name: string; is_demo: number; contact_email: string | null; provider_user_id: string | null }>(
    "SELECT id, name, is_demo, contact_email, provider_user_id FROM residences WHERE id = ? AND status = 'published'", str(fd, "residenceId", 60));
  if (!r) return { error: "This listing is not accepting enquiries." };
  if (r.is_demo) return { error: "This is a demo listing and cannot receive enquiries." };

  const user = await getUser();
  run("INSERT INTO enquiries (id, residence_id, user_id, name, email, phone, message, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", uid(), r.id, user?.id ?? null, name, email, phone, message, now());

  const to = r.contact_email ?? (r.provider_user_id ? get<{ email: string }>("SELECT email FROM users WHERE id = ?", r.provider_user_id)?.email : null);
  if (to) {
    await sendEmail(to, `New MyRoomza enquiry about ${r.name}`, `You have a new enquiry about "${r.name}".\n\nFrom: ${name}\nEmail: ${email}\nPhone: ${phone ?? "not provided"}\n\n${message}\n\nReply directly to the student. MyRoomza does not handle payments or bookings.`);
  }
  return { ok: true, message: "The provider will contact you using the details you gave. Please don't pay any money before viewing and confirming the listing." };
}
