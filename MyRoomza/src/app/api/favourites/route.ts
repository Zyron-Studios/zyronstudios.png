import { NextResponse } from "next/server";
import { getUser, rateLimit } from "@/server/auth";
import { get, run, now } from "@/server/db";
import { sameOrigin } from "@/server/origin";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!rateLimit(`fav:${u.id}`, 120, 60)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const body = (await req.json().catch(() => null)) as { id?: unknown } | null;
  const id = typeof body?.id === "string" ? body.id : "";
  if (!get("SELECT 1 FROM residences WHERE id = ?", id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (get("SELECT 1 FROM favourites WHERE user_id = ? AND residence_id = ?", u.id, id)) {
    run("DELETE FROM favourites WHERE user_id = ? AND residence_id = ?", u.id, id);
    return NextResponse.json({ saved: false });
  }
  run("INSERT INTO favourites (user_id, residence_id, created_at) VALUES (?, ?, ?)", u.id, id, now());
  return NextResponse.json({ saved: true });
}
