import "server-only";
import { all, get, run, tx, uid, now } from "./db";

/**
 * Community layer: ratings, reviews, comments and chat.
 * Everything here is parameterised SQL. Authorisation is enforced by the callers (server actions / pages).
 */

/* ------------------------------------------------------------------ ratings */

/** With 0 reviews the UI shows "No reviews yet" (no score). DEFAULT_RATING is only used internally so 0 reviews never counts against ranking. */
export const DEFAULT_RATING = 5;

export interface RatingSummary {
  /** Number shown to people (5.0 for "new" members). */
  display: number;
  /** Real number of published reviews. */
  count: number;
  /** True when there are no reviews yet, so the 5.0 is the starting value, not an average. */
  isNew: boolean;
  /** Value used for ranking decisions. */
  effective: number;
}

export function summarise(avg: number | null | undefined, count: number | null | undefined): RatingSummary {
  if (!count || avg == null) return { display: DEFAULT_RATING, count: 0, isNew: true, effective: DEFAULT_RATING };
  return { display: Math.round(avg * 10) / 10, count, isNew: false, effective: avg };
}

export function residenceRating(residenceId: string): RatingSummary {
  const row = get<{ avg: number | null; n: number }>(
    "SELECT AVG(rating) AS avg, COUNT(*) AS n FROM reviews WHERE residence_id = ? AND direction = 'student_to_host' AND status = 'published'", residenceId);
  return summarise(row?.avg, row?.n);
}

/** direction 'student_to_host' = a host's rating (given by students); 'host_to_student' = a student's rating (given by hosts). */
export function userRating(userId: string, direction: "student_to_host" | "host_to_student"): RatingSummary {
  const row = get<{ avg: number | null; n: number }>(
    "SELECT AVG(rating) AS avg, COUNT(*) AS n FROM reviews WHERE subject_user_id = ? AND direction = ? AND status = 'published'", userId, direction);
  return summarise(row?.avg, row?.n);
}

/** "Thandi Mokoena" becomes "Thandi M." so public reviews never expose full names. */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Student";
  if (parts.length === 1) return parts[0].slice(0, 30);
  return `${parts[0].slice(0, 30)} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

/* ------------------------------------------------------------------ premium (removed) */
/**
 * Premium status, "Sponsored" ranking and priority inboxes were removed: MyRoomza ranks listings and enquiries
 * without paid-looking boosts. These stubs keep older call sites compiling and always report "not premium".
 */
export type PremiumKind = "student" | "host";
export const premiumExpiry = (userId: string, kind: PremiumKind): string | null => { void userId; void kind; return null; };
export const isPremium = (userId: string | null | undefined, kind: PremiumKind): boolean => { void userId; void kind; return false; };
export const activePremiumUserIds = (kind: PremiumKind): Set<string> => { void kind; return new Set(); };
export const isSponsoredListing = (providerUserId: string | null, residenceId: string, premiumHosts: Set<string>): boolean => { void providerUserId; void residenceId; void premiumHosts; return false; };
export const isPriorityStudent = (studentUserId: string): boolean => { void studentUserId; return false; };
/* ------------------------------------------------------------------ reviews */

export interface ReviewComment {
  id: string; authorUserId: string | null; authorName: string; body: string; imageUrl: string | null; isHost: boolean; isDemo: boolean; createdAt: string;
}
export interface Review {
  id: string; residenceId: string; direction: "student_to_host" | "host_to_student";
  authorUserId: string | null; authorName: string; authorPremium: boolean;
  subjectUserId: string | null; rating: number; body: string; isDemo: boolean; createdAt: string;
  residenceName?: string; residenceSlug?: string;
  comments: ReviewComment[];
}
type R = Record<string, unknown>;

function attachComments(rows: R[], hostIdByResidence: Map<string, string | null>): Review[] {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id as string);
  const ph = ids.map(() => "?").join(",");
  const comments = all<R>(`SELECT * FROM review_comments WHERE review_id IN (${ph}) ORDER BY created_at`, ...ids);
  return rows.map((r) => ({
    id: r.id as string, residenceId: r.residence_id as string, direction: r.direction as Review["direction"],
    authorUserId: (r.author_user_id as string) ?? null, authorName: r.author_name as string,
    authorPremium: false,
    subjectUserId: (r.subject_user_id as string) ?? null, rating: r.rating as number, body: r.body as string,
    isDemo: !!r.is_demo, createdAt: r.created_at as string,
    residenceName: (r.residence_name as string) ?? undefined, residenceSlug: (r.residence_slug as string) ?? undefined,
    comments: comments.filter((c) => c.review_id === r.id).map((c): ReviewComment => ({
      id: c.id as string, authorUserId: (c.author_user_id as string) ?? null, authorName: c.author_name as string, body: c.body as string,
      imageUrl: c.image_file ? `/api/uploads/${c.image_file as string}` : null,
      isHost: !!c.author_user_id && c.author_user_id === hostIdByResidence.get(r.residence_id as string),
      isDemo: !!c.is_demo, createdAt: c.created_at as string,
    })),
  }));
}

function hostMap(residenceIds: string[]): Map<string, string | null> {
  const m = new Map<string, string | null>();
  if (!residenceIds.length) return m;
  const uniq = [...new Set(residenceIds)];
  for (const r of all<{ id: string; provider_user_id: string | null }>(`SELECT id, provider_user_id FROM residences WHERE id IN (${uniq.map(() => "?").join(",")})`, ...uniq)) m.set(r.id, r.provider_user_id);
  return m;
}

/** Reviews students wrote about a residence's host. Visible to everyone. */
export function getResidenceReviews(residenceId: string): Review[] {
  const rows = all<R>("SELECT * FROM reviews WHERE residence_id = ? AND direction = 'student_to_host' AND status = 'published' ORDER BY created_at DESC LIMIT 100", residenceId);
  return attachComments(rows, hostMap([residenceId]));
}

/** Reviews about a person: for a host, what students said; for a student, what hosts said. Visible to everyone. */
export function getUserReviews(userId: string, direction: Review["direction"]): Review[] {
  const rows = all<R>(
    `SELECT v.*, r.name AS residence_name, r.slug AS residence_slug FROM reviews v JOIN residences r ON r.id = v.residence_id
     WHERE v.subject_user_id = ? AND v.direction = ? AND v.status = 'published' ORDER BY v.created_at DESC LIMIT 100`, userId, direction);
  return attachComments(rows, hostMap(rows.map((r) => r.residence_id as string)));
}

/** Reviews a person has written (students about hosts, hosts about students). */
export function getReviewsWrittenBy(userId: string): Review[] {
  const rows = all<R>(
    `SELECT v.*, r.name AS residence_name, r.slug AS residence_slug FROM reviews v JOIN residences r ON r.id = v.residence_id
     WHERE v.author_user_id = ? AND v.status = 'published' ORDER BY v.created_at DESC LIMIT 100`, userId);
  return attachComments(rows, hostMap(rows.map((r) => r.residence_id as string)));
}

export function hasReviewed(userId: string, residenceId: string): boolean {
  return !!get("SELECT 1 FROM reviews WHERE author_user_id = ? AND residence_id = ? AND direction = 'student_to_host'", userId, residenceId);
}

/** A host may review a student only if that student has contacted them (chat or enquiry) about one of their listings. */
export function studentsHostMayReview(hostUserId: string): { studentId: string; residenceId: string }[] {
  return all<{ studentId: string; residenceId: string }>(
    `SELECT c.student_user_id AS studentId, c.residence_id AS residenceId FROM conversations c WHERE c.provider_user_id = ?
     UNION
     SELECT e.user_id AS studentId, e.residence_id AS residenceId FROM enquiries e JOIN residences r ON r.id = e.residence_id
       WHERE r.provider_user_id = ? AND e.user_id IS NOT NULL`, hostUserId, hostUserId);
}

export type ReviewResult = { ok: true; rewardedDays: number } | { ok: false; error: string };

/**
 * Reviews are deliberately NOT rewarded. Paying (in Premium or anything else) for reviews biases them and
 * conflicts with the "no fabricated or padded reviews" rule. Kept as a no-op so callers stay unchanged.
 */
function rewardReviewer(...args: [string, PremiumKind]): number {
  void args;
  return 0;
}

export function addReview(input: {
  residenceId: string; direction: Review["direction"]; authorUserId: string; authorName: string;
  subjectUserId: string | null; rating: number; body: string;
}): ReviewResult {
  try {
    return tx(() => {
      run(`INSERT INTO reviews (id, residence_id, direction, author_user_id, author_name, subject_user_id, rating, body, is_demo, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 'published', ?)`,
        uid(), input.residenceId, input.direction, input.authorUserId, shortName(input.authorName), input.subjectUserId, input.rating, input.body, now());
      const days = rewardReviewer(input.authorUserId, input.direction === "student_to_host" ? "student" : "host");
      return { ok: true as const, rewardedDays: days };
    });
  } catch (e) {
    if (String((e as Error).message).includes("UNIQUE")) return { ok: false, error: "You have already reviewed this one." };
    throw e;
  }
}

export function addComment(input: { reviewId: string; authorUserId: string; authorName: string; body: string; imageFile: string | null }): void {
  run("INSERT INTO review_comments (id, review_id, author_user_id, author_name, body, image_file, is_demo, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)",
    uid(), input.reviewId, input.authorUserId, shortName(input.authorName), input.body, input.imageFile, now());
}

export function reviewExists(reviewId: string): { residenceId: string } | undefined {
  const r = get<{ residence_id: string }>("SELECT residence_id FROM reviews WHERE id = ? AND status = 'published'", reviewId);
  return r ? { residenceId: r.residence_id } : undefined;
}

/* --------------------------------------------------------------- referrals (removed) */
/** Referrals only existed to grant Premium, which has been removed. Kept as no-ops for existing callers. */
export const recordReferral = (inviteeUserId: string, code: string, inviteeRole: "student" | "provider"): boolean => { void inviteeUserId; void code; void inviteeRole; return false; };
export const qualifyReferral = (inviteeUserId: string): void => { void inviteeUserId; };

/* ------------------------------------------------------------ conversations */

export interface Conversation {
  id: string; residenceId: string; residenceName: string; residenceSlug: string;
  studentUserId: string; studentName: string; providerUserId: string; providerName: string;
  lastMessageAt: string; lastMessage: string | null; unread: number; priorityStudent: boolean;
}
export interface ChatMessage { id: string; senderUserId: string; body: string; createdAt: string; mine?: boolean }

const CONV_SELECT = `SELECT c.*, r.name AS residence_name, r.slug AS residence_slug, su.name AS student_name, pu.name AS provider_name,
  (SELECT body FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_body,
  (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_user_id <> ? AND m.read_at IS NULL) AS unread
  FROM conversations c JOIN residences r ON r.id = c.residence_id JOIN users su ON su.id = c.student_user_id JOIN users pu ON pu.id = c.provider_user_id`;

function toConversation(r: R): Conversation {
  return {
    id: r.id as string, residenceId: r.residence_id as string, residenceName: r.residence_name as string, residenceSlug: r.residence_slug as string,
    studentUserId: r.student_user_id as string, studentName: shortName(r.student_name as string),
    providerUserId: r.provider_user_id as string, providerName: shortName(r.provider_name as string),
    lastMessageAt: r.last_message_at as string, lastMessage: (r.last_body as string) ?? null, unread: Number(r.unread) || 0,
    priorityStudent: false,
  };
}

export function listConversations(userId: string, role: "student" | "provider" | "admin"): Conversation[] {
  const col = role === "student" ? "c.student_user_id" : "c.provider_user_id";
  const list = all<R>(`${CONV_SELECT} WHERE ${col} = ? ORDER BY c.last_message_at DESC LIMIT 100`, userId, userId).map(toConversation);
  if (role !== "student") {
    list.sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
  }
  return list;
}

export function getConversationFor(id: string, userId: string): Conversation | undefined {
  const row = all<R>(`${CONV_SELECT} WHERE c.id = ? AND (c.student_user_id = ? OR c.provider_user_id = ?)`, userId, id, userId, userId)[0];
  return row ? toConversation(row) : undefined;
}

export function findOrCreateConversation(residenceId: string, studentUserId: string, providerUserId: string): string {
  const ex = get<{ id: string }>("SELECT id FROM conversations WHERE residence_id = ? AND student_user_id = ?", residenceId, studentUserId);
  if (ex) return ex.id;
  const id = uid(), t = now();
  run("INSERT INTO conversations (id, residence_id, student_user_id, provider_user_id, created_at, last_message_at) VALUES (?, ?, ?, ?, ?, ?)", id, residenceId, studentUserId, providerUserId, t, t);
  return id;
}

export function getMessages(conversationId: string, viewerId: string, after?: string): ChatMessage[] {
  const rows = after
    ? all<R>("SELECT * FROM messages WHERE conversation_id = ? AND created_at > ? ORDER BY created_at LIMIT 200", conversationId, after)
    : all<R>("SELECT * FROM (SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 200) ORDER BY created_at", conversationId);
  return rows.map((m) => ({ id: m.id as string, senderUserId: m.sender_user_id as string, body: m.body as string, createdAt: m.created_at as string, mine: m.sender_user_id === viewerId }));
}

export function markRead(conversationId: string, viewerId: string): void {
  run("UPDATE messages SET read_at = ? WHERE conversation_id = ? AND sender_user_id <> ? AND read_at IS NULL", now(), conversationId, viewerId);
}

export function addMessage(conversationId: string, senderId: string, body: string, at?: string): ChatMessage {
  const id = uid(), t = at ?? now();
  run("INSERT INTO messages (id, conversation_id, sender_user_id, body, created_at) VALUES (?, ?, ?, ?, ?)", id, conversationId, senderId, body, t);
  run("UPDATE conversations SET last_message_at = ? WHERE id = ?", t, conversationId);
  return { id, senderUserId: senderId, body, createdAt: t, mine: true };
}

/* ---------------------------------------------------------------- demo chat */

export const DEMO_HOST_ID = "demo-host";

/** The demo chat host is the seeded "Sample Host". Returns null when demo data has been cleared. */
export function demoChatTarget(): { residenceId: string; slug: string } | null {
  if (!get("SELECT 1 FROM users WHERE id = ?", DEMO_HOST_ID)) return null;
  return get<{ residenceId: string; slug: string }>("SELECT id AS residenceId, slug FROM residences WHERE is_demo = 1 AND status = 'published' ORDER BY featured DESC, name LIMIT 1") ?? null;
}

export { demoReply } from "@/lib/demoReply";

export const unreadCount = (userId: string) =>
  get<{ n: number }>(
    `SELECT COUNT(*) AS n FROM messages m JOIN conversations c ON c.id = m.conversation_id
     WHERE (c.student_user_id = ? OR c.provider_user_id = ?) AND m.sender_user_id <> ? AND m.read_at IS NULL`, userId, userId, userId)?.n ?? 0;

export interface FeaturedReview { id: string; authorName: string; rating: number; body: string; isDemo: boolean; residenceName: string; residenceSlug: string }

/** Best recent published student reviews of live listings, for the home page. Sample reviews stay flagged. */
export function getFeaturedReviews(limit = 6): FeaturedReview[] {
  return all<{ id: string; author_name: string; rating: number; body: string; is_demo: number; name: string; slug: string }>(
    `SELECT v.id, v.author_name, v.rating, v.body, v.is_demo, r.name, r.slug FROM reviews v JOIN residences r ON r.id = v.residence_id
     WHERE v.direction = 'student_to_host' AND v.status = 'published' AND v.rating >= 4 AND r.status = 'published' AND length(v.body) >= 40
     ORDER BY v.is_demo ASC, v.created_at DESC LIMIT ?`, limit)
    .map((r) => ({ id: r.id, authorName: shortName(r.author_name), rating: r.rating, body: r.body, isDemo: !!r.is_demo, residenceName: r.name, residenceSlug: r.slug }));
}
