import "server-only";
import { get, run, now } from "./db";
import type { SessionUser } from "./auth";

export interface Profile {
  avatarFile: string | null; bio: string; course: string; yearOfStudy: string; averageMarks: number | null; showMarks: boolean; city: string;
  institutionSlug: string | null; phone: string | null; hostBusiness: boolean;
}

type Row = { avatar_file: string | null; bio: string | null; course: string | null; year_of_study: string | null; average_marks: number | null; show_marks: number; city: string | null };

export function getProfile(userId: string, role: SessionUser["role"]): Profile {
  const p = get<Row>("SELECT * FROM user_profiles WHERE user_id = ?", userId);
  const s = get<{ institution_slug: string | null; phone: string | null }>("SELECT institution_slug, phone FROM student_profiles WHERE user_id = ?", userId);
  const host = role === "provider" ? get<{ phone: string }>("SELECT phone FROM provider_profiles WHERE user_id = ?", userId) : undefined;
  return {
    avatarFile: p?.avatar_file ?? null, bio: p?.bio ?? "", course: p?.course ?? "", yearOfStudy: p?.year_of_study ?? "",
    averageMarks: p?.average_marks ?? null, showMarks: !!p?.show_marks, city: p?.city ?? "",
    institutionSlug: s?.institution_slug ?? null, phone: s?.phone ?? host?.phone ?? null, hostBusiness: !!host,
  };
}

export const avatarUrl = (file: string | null | undefined) => (file ? `/api/uploads/${file}` : null);

export interface Completion { percent: number; items: { key: string; label: string; done: boolean; weight: number }[] }

/** Everything beyond name and email is optional; the percentage just shows how much of the profile is filled in. */
export function completion(role: SessionUser["role"], p: Profile): Completion {
  const items = role === "provider"
    ? [
        { key: "avatar", label: "Add a profile photo", done: !!p.avatarFile, weight: 25 },
        { key: "bio", label: "Write a short bio", done: p.bio.trim().length >= 20, weight: 25 },
        { key: "city", label: "Add your city", done: !!p.city.trim(), weight: 20 },
        { key: "business", label: "Add your business details", done: p.hostBusiness, weight: 30 },
      ]
    : [
        { key: "avatar", label: "Add a profile photo", done: !!p.avatarFile, weight: 15 },
        { key: "bio", label: "Write a short bio", done: p.bio.trim().length >= 20, weight: 15 },
        { key: "institution", label: "Choose where you study", done: !!p.institutionSlug, weight: 15 },
        { key: "course", label: "Add what you are studying", done: !!p.course.trim(), weight: 20 },
        { key: "year", label: "Add your year of study", done: !!p.yearOfStudy, weight: 10 },
        { key: "marks", label: "Add your average marks", done: p.averageMarks != null, weight: 10 },
        { key: "city", label: "Add your city", done: !!p.city.trim(), weight: 15 },
      ];
  return { percent: items.reduce((s, i) => s + (i.done ? i.weight : 0), 0), items };
}

export interface ProfileInput { bio: string; course: string; yearOfStudy: string; averageMarks: number | null; showMarks: boolean; city: string; avatarFile?: string | null }

export function saveProfile(userId: string, v: ProfileInput) {
  const cur = get<{ avatar_file: string | null }>("SELECT avatar_file FROM user_profiles WHERE user_id = ?", userId);
  const avatar = v.avatarFile === undefined ? cur?.avatar_file ?? null : v.avatarFile;
  run(`INSERT INTO user_profiles (user_id, avatar_file, bio, course, year_of_study, average_marks, show_marks, city, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET avatar_file = excluded.avatar_file, bio = excluded.bio, course = excluded.course, year_of_study = excluded.year_of_study,
       average_marks = excluded.average_marks, show_marks = excluded.show_marks, city = excluded.city, updated_at = excluded.updated_at`,
    userId, avatar, v.bio || null, v.course || null, v.yearOfStudy || null, v.averageMarks, v.showMarks ? 1 : 0, v.city || null, now());
}
