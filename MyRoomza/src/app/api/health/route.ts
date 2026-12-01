import { NextResponse } from "next/server";
import { get } from "@/server/db";

export const dynamic = "force-dynamic";

/** Liveness/readiness check for the host: confirms the app can open and query its database. Reveals nothing else. */
export function GET() {
  try {
    get("SELECT 1 AS ok");
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
