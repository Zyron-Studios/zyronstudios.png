"use server";

import fs from "node:fs";
import path from "node:path";
import { getUser, rateLimit } from "@/server/auth";
import { get, run, now, UPLOAD_DIR } from "@/server/db";
import { intIn, str, type ActionState } from "@/server/validate";
import { saveProfile } from "@/server/profile";

const YEARS = ["1", "2", "3", "4", "5", "6", "postgrad"];

/** Saves the optional profile details. Only the name is required; everything else can be added later. */
export async function saveProfileAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await getUser();
  if (!u) return { error: "Please sign in again." };
  if (!rateLimit(`profile:${u.id}`, 60, 3600)) return { error: "You're saving very often. Please wait a little." };
  const name = str(fd, "name", 80);
  const bio = str(fd, "bio", 400), course = str(fd, "course", 80), city = str(fd, "city", 60);
  const year = str(fd, "yearOfStudy", 10);
  const marksRaw = str(fd, "averageMarks", 3);
  const fe: Record<string, string> = {};
  if (name.length < 2) fe.name = "Enter your name.";
  if (year && !YEARS.includes(year)) fe.yearOfStudy = "Choose a year from the list.";
  const marks = marksRaw ? intIn(marksRaw, 0, 100) : null;
  if (marksRaw && marks == null) fe.averageMarks = "Enter a whole number from 0 to 100.";
  if (Object.keys(fe).length) return { fieldErrors: fe };

  // Avatar: "keep" leaves it alone, "remove" clears it, otherwise it must be a file this user uploaded.
  const av = str(fd, "avatarFile", 60);
  let avatar: string | null | undefined = undefined;
  if (av === "remove") avatar = null;
  else if (av && av !== "keep") {
    const mine = /^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(av) && get("SELECT 1 FROM user_uploads WHERE file = ? AND user_id = ?", av, u.id) && fs.existsSync(path.join(UPLOAD_DIR, av));
    if (!mine) return { error: "That photo could not be used. Please upload it again." };
    avatar = av;
  }

  run("UPDATE users SET name = ?, updated_at = ? WHERE id = ?", name, now(), u.id);
  if (u.role === "student") {
    const inst = str(fd, "institution", 100);
    const valid = inst && get("SELECT 1 FROM institutions WHERE slug = ?", inst) ? inst : null;
    run("INSERT INTO student_profiles (user_id, phone, institution_slug) VALUES (?, NULL, ?) ON CONFLICT(user_id) DO UPDATE SET institution_slug = excluded.institution_slug", u.id, valid);
  }
  saveProfile(u.id, { bio, course, yearOfStudy: year, averageMarks: marks, showMarks: str(fd, "showMarks", 3) === "on", city, avatarFile: avatar });
  return { ok: true, message: "Profile saved." };
}
