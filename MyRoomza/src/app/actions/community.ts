"use server";

import { redirect } from "next/navigation";
import { get } from "@/server/db";
import { UPLOAD_DIR } from "@/server/db";
import fs from "node:fs";
import path from "node:path";
import { clientKey, getUser, rateLimit } from "@/server/auth";
import { after } from "next/server";
import { sendEmail, absoluteUrl, emailHtml } from "@/server/email";
import { intIn, str, type ActionState } from "@/server/validate";
import {
  addComment, addMessage, addReview, DEMO_HOST_ID, demoChatTarget, demoReply, findOrCreateConversation, getConversationFor, reviewExists, shortName, studentsHostMayReview, type ChatMessage,
} from "@/server/social";

const REVIEW_MIN = 20, REVIEW_MAX = 1200;

/** A student reviews a residence's host. One review per student per residence. */
export async function addReviewAction(_: ActionState, fd: FormData): Promise<ActionState> {
  if (str(fd, "website_url")) return { ok: true, message: "Thanks." };
  const u = await getUser();
  if (!u) return { error: "Please sign in to write a review." };
  if (u.role !== "student") return { error: "Only student accounts can review a residence." };
  const rating = intIn(str(fd, "rating", 2), 1, 5);
  const body = str(fd, "body", REVIEW_MAX);
  const fe: Record<string, string> = {};
  if (!rating) fe.rating = "Choose a rating from 1 to 5 stars.";
  if (body.length < REVIEW_MIN) fe.body = `Please write at least ${REVIEW_MIN} characters so the review is useful.`;
  if (Object.keys(fe).length) return { fieldErrors: fe };
  if (!rateLimit(`review:${u.id}`, 10, 86400) || !rateLimit(`review:ip:${await clientKey()}`, 20, 86400)) return { error: "You've posted several reviews today. Please try again tomorrow." };

  const r = get<{ id: string; is_demo: number; provider_user_id: string | null }>("SELECT id, is_demo, provider_user_id FROM residences WHERE id = ? AND status = 'published'", str(fd, "residenceId", 60));
  if (!r) return { error: "This listing cannot be reviewed." };
  if (r.is_demo) return { error: "This is a demo listing. Demo listings cannot be reviewed." };
  if (r.provider_user_id === u.id) return { error: "You can't review your own listing." };

  const res = addReview({ residenceId: r.id, direction: "student_to_host", authorUserId: u.id, authorName: u.name, subjectUserId: r.provider_user_id, rating: rating!, body });
  if (!res.ok) return { error: res.error };
  return { ok: true, message: "Thank you! Your review is live." };
}

/** A host reviews a student who contacted them. */
export async function addHostReviewAction(_: ActionState, fd: FormData): Promise<ActionState> {
  if (str(fd, "website_url")) return { ok: true, message: "Thanks." };
  const u = await getUser();
  if (!u || (u.role !== "provider" && u.role !== "admin")) return { error: "Only hosts can review students." };
  const studentId = str(fd, "studentId", 60), residenceId = str(fd, "residenceId", 60);
  const rating = intIn(str(fd, "rating", 2), 1, 5), body = str(fd, "body", REVIEW_MAX);
  const fe: Record<string, string> = {};
  if (!rating) fe.rating = "Choose a rating from 1 to 5 stars.";
  if (body.length < REVIEW_MIN) fe.body = `Please write at least ${REVIEW_MIN} characters.`;
  if (Object.keys(fe).length) return { fieldErrors: fe };
  if (!rateLimit(`hreview:${u.id}`, 20, 86400)) return { error: "You've posted several reviews today. Please try again tomorrow." };
  if (!studentsHostMayReview(u.id).some((p) => p.studentId === studentId && p.residenceId === residenceId)) return { error: "You can only review students who have contacted you about your listing." };
  const res = addReview({ residenceId, direction: "host_to_student", authorUserId: u.id, authorName: u.name, subjectUserId: studentId, rating: rating!, body });
  if (!res.ok) return { error: res.error };
  return { ok: true, message: "Review posted." };
}

/** Anyone signed in can comment on a review, optionally with one photo uploaded through /api/review-images. */
export async function addCommentAction(_: ActionState, fd: FormData): Promise<ActionState> {
  if (str(fd, "website_url")) return { ok: true, message: "Thanks." };
  const u = await getUser();
  if (!u) return { error: "Please sign in to comment." };
  const body = str(fd, "body", 800);
  if (body.length < 2) return { fieldErrors: { body: "Write a comment first." } };
  if (!rateLimit(`comment:${u.id}`, 30, 3600)) return { error: "You're commenting very quickly. Please wait a little." };
  const rv = reviewExists(str(fd, "reviewId", 60));
  if (!rv) return { error: "That review is no longer available." };
  const imageFile = str(fd, "imageFile", 60) || null;
  if (imageFile) {
    const mine = /^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(imageFile) && get("SELECT 1 FROM user_uploads WHERE file = ? AND user_id = ?", imageFile, u.id);
    const used = get("SELECT 1 FROM review_comments WHERE image_file = ?", imageFile);
    if (!mine || used || !fs.existsSync(path.join(UPLOAD_DIR, imageFile))) return { error: "That photo could not be attached. Please upload it again." };
  }
  addComment({ reviewId: str(fd, "reviewId", 60), authorUserId: u.id, authorName: u.name, body, imageFile });
  return { ok: true, message: "Comment added." };
}

/** Student opens (or resumes) a chat with the host of a listing. */
export async function startChatAction(fd: FormData) {
  const residenceId = str(fd, "residenceId", 60);
  const r = get<{ id: string; slug: string; is_demo: number; provider_user_id: string | null }>("SELECT id, slug, is_demo, provider_user_id FROM residences WHERE id = ? AND status = 'published'", residenceId);
  if (!r) redirect("/accommodation");
  const u = await getUser();
  if (!u) redirect(`/sign-in?next=${encodeURIComponent(`/residences/${r.slug}`)}`);
  if (u.role !== "student") redirect(`/residences/${r.slug}?chat=students-only`);
  if (r.is_demo) redirect("/demo-chat");
  if (!r.provider_user_id) redirect(`/residences/${r.slug}?chat=demo`);
  if (!rateLimit(`chatstart:${u.id}`, 15, 3600)) redirect(`/residences/${r.slug}?chat=slow-down`);
  redirect(`/messages/${findOrCreateConversation(r.id, u.id, r.provider_user_id)}`);
}

/** Emails the other person about a chat message, with a link straight to the conversation. Runs after the response so chat stays fast. */
function emailAboutMessage(toUserId: string, fromName: string, residenceName: string, conversationId: string, body: string) {
  const to = get<{ email: string }>("SELECT email FROM users WHERE id = ? AND disabled_at IS NULL", toUserId);
  if (!to) return;
  const link = absoluteUrl(`/messages/${conversationId}`);
  const excerpt = body.length > 400 ? `${body.slice(0, 400)}…` : body;
  const text = `${fromName} sent you a message about "${residenceName}":\n\n"${excerpt}"\n\nReply here:\n${link}\n\nNever pay before viewing a place and getting a written lease.`;
  after(() => sendEmail(to.email, `New message from ${fromName} about ${residenceName}`, text, emailHtml(`New message from ${fromName}`, `About "${residenceName}":\n\n"${excerpt}"`, "Open the conversation", link)));
}

export async function sendMessageAction(conversationId: string, rawBody: string): Promise<{ ok: true; id: string; createdAt: string; reply?: ChatMessage } | { ok: false; error: string }> {
  const u = await getUser();
  if (!u) return { ok: false, error: "Please sign in again." };
  const body = String(rawBody ?? "").replace(/\r\n/g, "\n").replace(/\n{4,}/g, "\n\n\n").trim().slice(0, 2000);
  if (!body) return { ok: false, error: "Write a message first." };
  if (!rateLimit(`msg:${u.id}`, 40, 600)) return { ok: false, error: "You're sending messages very quickly. Please wait a moment." };
  const conv = getConversationFor(conversationId, u.id);
  if (!conv) return { ok: false, error: "This conversation is not available." };

  const msg = addMessage(conversationId, u.id, body);
  const otherId = u.id === conv.studentUserId ? conv.providerUserId : conv.studentUserId;
  emailAboutMessage(otherId, shortName(u.name), conv.residenceName, conversationId, body);

  // Demo chat: the seeded Sample Host answers automatically so the chat can be tried without a real host.
  if (conv.providerUserId === DEMO_HOST_ID && u.id === conv.studentUserId) {
    const at = new Date(Date.now() + 1200).toISOString(); // a short "typing" delay before the reply appears
    const text = demoReply(body);
    const reply = addMessage(conversationId, DEMO_HOST_ID, text, at);
    emailAboutMessage(u.id, "Sample Host", conv.residenceName, conversationId, text);
    return { ok: true, id: msg.id, createdAt: msg.createdAt, reply: { ...reply, mine: false } };
  }
  return { ok: true, id: msg.id, createdAt: msg.createdAt };
}

/** Opens (or resumes) the demo chat with the automated Sample Host. */
export async function startDemoChatAction() {
  const u = await getUser();
  if (!u) redirect("/sign-in?next=%2Fdemo-chat");
  if (u.role !== "student") redirect("/demo-chat?note=students-only");
  const target = demoChatTarget();
  if (!target) redirect("/demo-chat?note=unavailable");
  redirect(`/messages/${findOrCreateConversation(target.residenceId, u.id, DEMO_HOST_ID)}`);
}
