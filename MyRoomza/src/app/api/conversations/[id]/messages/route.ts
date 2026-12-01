import { NextResponse } from "next/server";
import { getUser } from "@/server/auth";
import { getConversationFor, getMessages, markRead } from "@/server/social";

export const dynamic = "force-dynamic";

/** Polling endpoint for the chat thread. Only the two participants can read it. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await params;
  const conv = getConversationFor(id, u.id);
  if (!conv) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const after = new URL(req.url).searchParams.get("after") ?? undefined;
  const messages = getMessages(id, u.id, after && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(after) ? after : undefined);
  markRead(id, u.id);
  return NextResponse.json({ messages }, { headers: { "Cache-Control": "no-store" } });
}
