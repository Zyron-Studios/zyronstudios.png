import { NextResponse } from "next/server";
import { getUser } from "@/server/auth";
import { all } from "@/server/db";
import { avatarUrl, completion, getProfile } from "@/server/profile";
import { unreadCount } from "@/server/social";

export const dynamic = "force-dynamic";

export async function GET() {
  const u = await getUser();
  const headers = { "Cache-Control": "no-store" };
  if (!u) return NextResponse.json({ user: null, favourites: [] }, { headers });
  const favourites = all<{ residence_id: string }>("SELECT residence_id FROM favourites WHERE user_id = ?", u.id).map((f) => f.residence_id);
  const prof = getProfile(u.id, u.role);
  return NextResponse.json({ user: { id: u.id, name: u.name, email: u.email, role: u.role, avatarUrl: avatarUrl(prof.avatarFile), profilePercent: completion(u.role, prof).percent, unread: unreadCount(u.id) }, favourites }, { headers });
}
