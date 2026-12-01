import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getUser, rateLimit } from "@/server/auth";
import { get, run, uid, now, UPLOAD_DIR } from "@/server/db";
import { sameOrigin } from "@/server/origin";

const MAX_BYTES = 6 * 1024 * 1024;
const MAX_PHOTOS = 15;

/** Identify the real file type from magic bytes. The client-supplied type and filename are never trusted. */
function sniff(b: Buffer): "jpg" | "png" | "webp" | null {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.length > 12 && b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "webp";
  return null;
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const u = await getUser();
  if (!u || (u.role !== "provider" && u.role !== "admin")) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const { id } = await params;
  const res = get<{ provider_user_id: string | null; name: string }>("SELECT provider_user_id, name FROM residences WHERE id = ?", id);
  if (!res || (u.role !== "admin" && res.provider_user_id !== u.id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!rateLimit(`upload:${u.id}`, 60, 600)) return NextResponse.json({ error: "Too many uploads. Wait a few minutes." }, { status: 429 });

  const count = get<{ n: number }>("SELECT COUNT(*) AS n FROM residence_images WHERE residence_id = ?", id)!.n;
  if (count >= MAX_PHOTOS) return NextResponse.json({ error: `You can add up to ${MAX_PHOTOS} photos.` }, { status: 400 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file received." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Photo is larger than 6 MB." }, { status: 413 });
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniff(buf);
  if (!ext) return NextResponse.json({ error: "Only JPEG, PNG or WebP photos are accepted." }, { status: 415 });

  const imageId = crypto.randomUUID();
  fs.writeFileSync(path.join(UPLOAD_DIR, `${imageId}.${ext}`), buf, { mode: 0o640 });
  run("INSERT INTO residence_images (id, residence_id, file, alt, position, created_at) VALUES (?, ?, ?, ?, ?, ?)", imageId, id, `${imageId}.${ext}`, `${res.name} photo ${count + 1}`, count, now());
  run("UPDATE residences SET updated_at = ? WHERE id = ?", now(), id);
  void uid;
  return NextResponse.json({ id: imageId, url: `/api/uploads/${imageId}.${ext}` });
}
