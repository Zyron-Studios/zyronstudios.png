"use server";

import { redirect } from "next/navigation";
import { get, run, uid, now } from "@/server/db";
import {
  audit, clientKey, consumeToken, createSession, createToken, destroySession, hashPassword,
  passwordProblem, rateLimit, requireUser, verifyPassword,
} from "@/server/auth";
import { sendEmail, absoluteUrl } from "@/server/email";
import { isEmail, optStr, safeNext, str, normalisePhone, type ActionState } from "@/server/validate";

const GENERIC_SIGNIN_ERROR = "Email or password is incorrect.";

export async function signOutAction() {
  await destroySession();
  redirect("/");
}

async function sendVerification(userId: string, email: string) {
  const token = createToken(userId, "verify_email", 48);
  await sendEmail(email, "Verify your MyRoomza email", `Welcome to MyRoomza.\n\nConfirm your email address:\n${absoluteUrl(`/verify-email?token=${token}`)}\n\nThis link expires in 48 hours. If you did not create an account, ignore this email.`);
}

export async function registerAction(_: ActionState, fd: FormData): Promise<ActionState> {
  if (str(fd, "website_url")) return { ok: true, message: "Thanks." }; // honeypot: silently drop bots
  if (!rateLimit(`register:${await clientKey()}`, 8, 3600)) return { error: "Too many attempts. Please try again later." };

  const name = str(fd, "name", 100), email = str(fd, "email", 254).toLowerCase(), password = String(fd.get("password") ?? "");
  const role = str(fd, "role") === "provider" ? "provider" : "student";
  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Enter your full name.";
  if (!isEmail(email)) fieldErrors.email = "Enter a valid email address.";
  const pw = passwordProblem(password);
  if (pw) fieldErrors.password = pw;
  if (!fd.get("terms")) fieldErrors.terms = "You must accept the Terms and Privacy Policy.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  if (get("SELECT 1 FROM users WHERE email = ?", email)) {
    return { fieldErrors: { email: "An account with this email already exists. Try signing in." } };
  }
  const id = uid(), stamp = now();
  run("INSERT INTO users (id, email, password_hash, name, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)", id, email, hashPassword(password), name, role, stamp, stamp);
  await sendVerification(id, email);
  await createSession(id);
  redirect(role === "provider" ? "/provider/onboarding" : safeNext(str(fd, "next"), "/account"));
}

export async function signInAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = str(fd, "email", 254).toLowerCase(), password = String(fd.get("password") ?? "");
  const key = await clientKey();
  if (!rateLimit(`signin:ip:${key}`, 20, 900) || !rateLimit(`signin:acct:${email}`, 8, 900)) {
    return { error: "Too many sign-in attempts. Please wait 15 minutes and try again." };
  }
  const u = get<{ id: string; password_hash: string; disabled_at: string | null; role: string }>("SELECT id, password_hash, disabled_at, role FROM users WHERE email = ?", email);
  if (!u || !verifyPassword(password, u.password_hash)) return { error: GENERIC_SIGNIN_ERROR };
  if (u.disabled_at) return { error: "This account has been suspended. Please contact support." };
  await createSession(u.id);
  const fallback = u.role === "admin" ? "/admin" : u.role === "provider" ? "/provider" : "/account";
  redirect(safeNext(str(fd, "next"), fallback));
}

export async function forgotPasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = str(fd, "email", 254).toLowerCase();
  if (!isEmail(email)) return { fieldErrors: { email: "Enter a valid email address." } };
  if (!rateLimit(`forgot:${await clientKey()}`, 6, 3600)) return { error: "Too many requests. Please try again later." };
  const u = get<{ id: string }>("SELECT id FROM users WHERE email = ? AND disabled_at IS NULL", email);
  if (u) {
    const token = createToken(u.id, "reset_password", 1);
    await sendEmail(email, "Reset your MyRoomza password", `Use this link to choose a new password (valid for 1 hour):\n${absoluteUrl(`/reset-password?token=${token}`)}\n\nIf you did not request this, ignore this email.`);
  }
  // Same response whether or not the account exists, so emails cannot be enumerated.
  return { ok: true, message: "If an account exists for that email, a reset link has been sent." };
}

export async function resetPasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const password = String(fd.get("password") ?? "");
  const pw = passwordProblem(password);
  if (pw) return { fieldErrors: { password: pw } };
  if (!rateLimit(`reset:${await clientKey()}`, 10, 3600)) return { error: "Too many attempts. Please try again later." };
  const userId = consumeToken(str(fd, "token", 200), "reset_password");
  if (!userId) return { error: "This reset link is invalid or has expired. Request a new one." };
  run("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", hashPassword(password), now(), userId);
  run("DELETE FROM sessions WHERE user_id = ?", userId); // sign out everywhere
  redirect("/sign-in?reset=1");
}

export async function resendVerificationAction(): Promise<void> {
  const u = await requireUser();
  if (!u.emailVerified && rateLimit(`verify:${u.id}`, 3, 3600)) await sendVerification(u.id, u.email);
}

export async function updateProfileAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireUser();
  const name = str(fd, "name", 100);
  const phoneRaw = str(fd, "phone", 30);
  const phone = phoneRaw ? normalisePhone(phoneRaw) : null;
  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Enter your name.";
  if (phoneRaw && !phone) fieldErrors.phone = "Enter a valid phone number.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };
  run("UPDATE users SET name = ?, updated_at = ? WHERE id = ?", name, now(), u.id);
  if (u.role === "student") {
    const inst = optStr(fd, "institution", 100);
    const valid = inst && get("SELECT 1 FROM institutions WHERE slug = ?", inst) ? inst : null;
    run("INSERT INTO student_profiles (user_id, phone, institution_slug) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET phone = excluded.phone, institution_slug = excluded.institution_slug", u.id, phone, valid);
  }
  return { ok: true, message: "Profile updated." };
}

export async function changePasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await requireUser();
  const cur = String(fd.get("current") ?? ""), next = String(fd.get("password") ?? "");
  const row = get<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", u.id);
  if (!rateLimit(`chpw:${u.id}`, 6, 900)) return { error: "Too many attempts. Try again later." };
  if (!row || !verifyPassword(cur, row.password_hash)) return { fieldErrors: { current: "Current password is incorrect." } };
  const pw = passwordProblem(next);
  if (pw) return { fieldErrors: { password: pw } };
  run("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", hashPassword(next), now(), u.id);
  return { ok: true, message: "Password changed." };
}

/** Records a deletion request for an administrator to action (POPIA data-subject request). */
export async function requestDeletionAction(): Promise<void> {
  const u = await requireUser();
  run("UPDATE users SET deletion_requested_at = ? WHERE id = ? AND deletion_requested_at IS NULL", now(), u.id);
  audit(u, "account.deletion_requested", "user", u.id);
  redirect("/account?deletion=requested");
}
