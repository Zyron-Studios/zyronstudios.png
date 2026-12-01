"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { deleteImageAction, moveImageAction, updateAltAction } from "@/app/actions/provider";

interface Img { id: string; url: string; alt: string }
interface Upload { name: string; progress: number; error?: string }
const MAX_EDGE = 2000;

/** Resize and re-encode in the browser before upload to keep files small (JPEG, max 2000px). */
async function compress(file: File): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Only JPEG, PNG or WebP photos are accepted.");
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/jpeg", 0.85));
  if (!blob) throw new Error("Could not process this photo.");
  return blob;
}

function send(listingId: string, blob: Blob, onProgress: (p: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/provider/listings/${listingId}/photos`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      if (xhr.status < 300) return resolve();
      try { reject(new Error(JSON.parse(xhr.responseText).error)); } catch { reject(new Error("Upload failed.")); }
    };
    xhr.onerror = () => reject(new Error("Network error. Please try again."));
    const fd = new FormData(); fd.append("file", blob, "photo.jpg");
    xhr.send(fd);
  });
}

export function PhotoManager({ listingId, images }: { listingId: string; images: Img[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [preview, setPreview] = useState<string[]>([]);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, 15 - images.length);
    setUploads(list.map((f) => ({ name: f.name, progress: 0 })));
    setPreview(list.map((f) => URL.createObjectURL(f)));
    await Promise.all(list.map(async (f, i) => {
      const patch = (p: Partial<Upload>) => setUploads((u) => u.map((x, j) => (j === i ? { ...x, ...p } : x)));
      try { await send(listingId, await compress(f), (progress) => patch({ progress })); patch({ progress: 100 }); }
      catch (e) { patch({ error: e instanceof Error ? e.message : "Upload failed." }); }
    }));
    preview.forEach(URL.revokeObjectURL);
    setPreview([]);
    router.refresh();
    if (input.current) input.current.value = "";
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border-2 border-dashed border-line bg-surface p-6 text-center">
        <ImagePlus size={32} aria-hidden className="mx-auto text-royal-600" />
        <p className="mt-2 font-bold text-navy-900">Add photos of the real property</p>
        <p className="text-sm text-muted">JPEG, PNG or WebP · up to 15 photos · large photos are resized automatically · only upload photos you own or have permission to use</p>
        <label className="btn btn-primary mt-3 cursor-pointer">
          Choose photos
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => onFiles(e.target.files)} disabled={images.length >= 15} />
        </label>
      </div>

      {uploads.length > 0 && (
        <ul className="space-y-2" aria-live="polite">
          {uploads.map((u, i) => (
            <li key={i} className="rounded-xl border border-line p-3 text-sm">
              <div className="flex items-center justify-between gap-2"><span className="truncate font-medium">{u.name}</span>{u.error ? <span className="font-semibold text-coral-700">{u.error}</span> : u.progress < 100 ? <Loader2 size={16} className="animate-spin" aria-label="Uploading" /> : <span className="font-semibold text-emerald-700">Uploaded</span>}</div>
              {!u.error && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-royal-100" role="progressbar" aria-valuenow={u.progress} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-royal-600 transition-all" style={{ width: `${u.progress}%` }} /></div>}
            </li>
          ))}
        </ul>
      )}

      {images.length === 0 ? <p className="text-sm text-muted">No photos yet. Listings without photos are shown with a “No photos supplied” notice.</p> : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {images.map((img, i) => (
            <li key={img.id} className="card overflow-hidden">
              <div className="relative aspect-[4/3] bg-royal-50"><Image src={img.url} alt={img.alt} fill sizes="(min-width:640px) 40vw, 100vw" className="object-cover" /><span className="absolute left-2 top-2 rounded-full bg-navy-950/80 px-2 py-0.5 text-xs font-bold text-white">{i === 0 ? "Cover photo" : i + 1}</span></div>
              <div className="space-y-2 p-3">
                <form action={updateAltAction} className="flex gap-2">
                  <input type="hidden" name="listingId" value={listingId} /><input type="hidden" name="imageId" value={img.id} />
                  <label className="sr-only" htmlFor={`alt-${img.id}`}>Photo description</label>
                  <input id={`alt-${img.id}`} name="alt" defaultValue={img.alt} maxLength={160} className="field !min-h-10 text-sm" />
                  <button className="btn btn-outline !min-h-10 !px-3 text-sm">Save</button>
                </form>
                <div className="flex gap-2">
                  {(["up", "down"] as const).map((d) => (
                    <form key={d} action={moveImageAction}><input type="hidden" name="listingId" value={listingId} /><input type="hidden" name="imageId" value={img.id} /><input type="hidden" name="dir" value={d} />
                      <button disabled={(d === "up" && i === 0) || (d === "down" && i === images.length - 1)} aria-label={`Move photo ${i + 1} ${d === "up" ? "earlier" : "later"}`} className="btn btn-outline !min-h-10 !px-3 disabled:opacity-40">{d === "up" ? <ArrowUp size={16} aria-hidden /> : <ArrowDown size={16} aria-hidden />}</button></form>
                  ))}
                  <form action={deleteImageAction} className="ml-auto"><input type="hidden" name="listingId" value={listingId} /><input type="hidden" name="imageId" value={img.id} />
                    <button aria-label={`Remove photo ${i + 1}`} className="btn btn-outline !min-h-10 !px-3 !text-coral-700"><Trash2 size={16} aria-hidden /> Remove</button></form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
