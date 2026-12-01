import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getUser, rateLimit } from "@/server/auth";
import { run, now, UPLOAD_DIR } from "@/server/db";
import { sameOrigin } from "@/server/origin";

const MAX_BYTES = 4 * 1024 * 1024;

/** Real file type from magic bytes; the client-supplied type and filename are never trusted. */
function sniff(b: Buffer): "jpg" | "png" | "webp" | null {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.length > 12 && b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "webp";
  return null;
}

/** Upload one image to attach to a review comment. Signed-in users only. The comment action later checks the file belongs to the user. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "Sign in to add a photo." }, { status: 401 });
  if (!rateLimit(`rimg:${u.id}`, 20, 3600)) return NextResponse.json({ error: "Too many uploads. Try again later." }, { status: 429 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file received." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Photo is larger than 4 MB." }, { status: 413 });
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniff(buf);
  if (!ext) return NextResponse.json({ error: "Only JPEG, PNG or WebP photos are accepted." }, { status: 415 });
  const name = `${crypto.randomUUID()}.${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), buf, { mode: 0o640 });
  run("INSERT INTO user_uploads (file, user_id, created_at) VALUES (?, ?, ?)", name, u.id, now());
  return NextResponse.json({ file: name, url: `/api/uploads/${name}` });
}
