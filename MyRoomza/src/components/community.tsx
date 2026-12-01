"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Check, Copy, ImagePlus, Loader2, Send, Star, X } from "lucide-react";
import { FormMessage, Honeypot, SubmitButton } from "./forms";
import { addCommentAction, addHostReviewAction, addReviewAction, sendMessageAction } from "@/app/actions/community";
import type { ActionState } from "@/server/validate";
import type { ChatMessage } from "@/server/social";

const init: ActionState = {};

function StarInput({ error }: { error?: string }) {
  const [v, setV] = useState(0);
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold text-navy-900">Your rating</legend>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer">
            <input type="radio" name="rating" value={n} className="peer sr-only" onChange={() => setV(n)} required />
            <span className="sr-only">{n} star{n === 1 ? "" : "s"}</span>
            <Star size={30} aria-hidden className={`transition peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-royal-500 ${n <= v ? "fill-amber-400 text-amber-400" : "text-slate-300 hover:text-amber-300"}`} />
          </label>
        ))}
      </div>
      {error && <p className="mt-1 text-sm font-medium text-coral-700">{error}</p>}
    </fieldset>
  );
}

function useRefreshOnOk(state: ActionState, form: React.RefObject<HTMLFormElement | null>, reset = true) {
  const router = useRouter();
  useEffect(() => { if (state.ok) { if (reset) form.current?.reset(); router.refresh(); } }, [state, router, form, reset]);
}

/** Student reviews a host/residence. */
export function ReviewForm({ residenceId }: { residenceId: string }) {
  const [s, action] = useActionState(addReviewAction, init);
  const form = useRef<HTMLFormElement>(null);
  useRefreshOnOk(s, form, false);
  const e = s.fieldErrors ?? {};
  return (
    <form ref={form} action={action} className="space-y-3" noValidate>
      <input type="hidden" name="residenceId" value={residenceId} />
      <Honeypot />
      <FormMessage state={s} />
      <StarInput error={e.rating} />
      <div>
        <label htmlFor="rv-body" className="mb-1 block text-sm font-semibold text-navy-900">Your review</label>
        <textarea id="rv-body" name="body" required minLength={20} maxLength={1200} className="field min-h-28 py-3" placeholder="What was the host and the place like? Be honest and specific." aria-invalid={!!e.body} />
        {e.body && <p className="mt-1 text-sm font-medium text-coral-700">{e.body}</p>}
      </div>
      <SubmitButton className="btn btn-primary" pendingLabel="Posting…">Post review</SubmitButton>
    </form>
  );
}

/** Host reviews a student who contacted them. */
export function HostReviewForm({ studentId, residenceId }: { studentId: string; residenceId: string }) {
  const [s, action] = useActionState(addHostReviewAction, init);
  const form = useRef<HTMLFormElement>(null);
  useRefreshOnOk(s, form, false);
  const e = s.fieldErrors ?? {};
  return (
    <form ref={form} action={action} className="space-y-3" noValidate>
      <input type="hidden" name="studentId" value={studentId} />
      <input type="hidden" name="residenceId" value={residenceId} />
      <Honeypot />
      <FormMessage state={s} />
      <StarInput error={e.rating} />
      <div>
        <label htmlFor="hr-body" className="mb-1 block text-sm font-semibold text-navy-900">Your review of this student</label>
        <textarea id="hr-body" name="body" required minLength={20} maxLength={1200} className="field min-h-24 py-3" placeholder="How was communication and reliability?" aria-invalid={!!e.body} />
        {e.body && <p className="mt-1 text-sm font-medium text-coral-700">{e.body}</p>}
      </div>
      <SubmitButton className="btn btn-primary" pendingLabel="Posting…">Post review</SubmitButton>
    </form>
  );
}

/** Comment on a review, with one optional photo. */
export function CommentForm({ reviewId }: { reviewId: string }) {
  const [s, action] = useActionState(addCommentAction, init);
  const form = useRef<HTMLFormElement>(null);
  const [img, setImg] = useState<{ file: string; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  // Clear the attached photo after a successful post (adjust state during render when the action result changes).
  const [seen, setSeen] = useState(s);
  if (seen !== s) { setSeen(s); if (s.ok) { setImg(null); setErr(""); } }
  useRefreshOnOk(s, form);

  async function pick(f: File | undefined) {
    if (!f) return;
    setBusy(true); setErr("");
    try {
      const fd = new FormData(); fd.set("file", f);
      const res = await fetch("/api/review-images", { method: "POST", body: fd });
      const j = await res.json();
      if (!res.ok) setErr(j.error ?? "Upload failed."); else setImg({ file: j.file, url: j.url });
    } catch { setErr("Upload failed. Check your connection."); }
    setBusy(false);
  }
  const id = `cm-${reviewId}`;
  return (
    <form ref={form} action={action} className="mt-3 space-y-2" noValidate>
      <input type="hidden" name="reviewId" value={reviewId} />
      <input type="hidden" name="imageFile" value={img?.file ?? ""} />
      <Honeypot />
      <FormMessage state={s} />
      <label htmlFor={id} className="sr-only">Add a comment</label>
      <textarea id={id} name="body" required maxLength={800} rows={2} className="field min-h-16 py-2 text-sm" placeholder="Add a comment…" />
      {img && (
        <div className="relative inline-block">
          <Image src={img.url} alt="Photo to attach" width={120} height={90} unoptimized className="h-20 w-auto rounded-lg object-cover" />
          <button type="button" onClick={() => setImg(null)} aria-label="Remove photo" className="absolute -right-2 -top-2 rounded-full bg-navy-900 p-1 text-white"><X size={12} aria-hidden /></button>
        </div>
      )}
      {err && <p role="alert" className="text-sm font-medium text-coral-700">{err}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <label className="btn btn-outline !min-h-9 cursor-pointer !px-3 !py-1.5 text-sm">
          {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <ImagePlus size={15} aria-hidden />} Attach a photo
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} disabled={busy} />
        </label>
        <SubmitButton className="btn btn-primary !min-h-9 !px-4 !py-1.5 text-sm" pendingLabel="Posting…">Comment</SubmitButton>
      </div>
    </form>
  );
}

/** Live chat thread. Polls every few seconds while visible; messages are only readable by the two participants. */
export function ChatThread({ conversationId, meId, initial }: { conversationId: string; meId: string; initial: ChatMessage[] }) {
  const [msgs, setMsgs] = useState<ChatMessage[]>(initial);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const last = useRef(initial.length ? initial[initial.length - 1].createdAt : "");

  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs.length, typing]);
  useEffect(() => {
    let stop = false;
    const tick = async () => {
      if (stop || document.hidden) return;
      try {
        const res = await fetch(`/api/conversations/${conversationId}/messages${last.current ? `?after=${encodeURIComponent(last.current)}` : ""}`, { cache: "no-store" });
        if (!res.ok) return;
        const j = (await res.json()) as { messages: ChatMessage[] };
        if (j.messages.length) {
          setMsgs((cur) => { const seen = new Set(cur.map((m) => m.id)); const add = j.messages.filter((m) => !seen.has(m.id)); return add.length ? [...cur, ...add] : cur; });
          last.current = j.messages[j.messages.length - 1].createdAt;
        }
      } catch { /* offline: try again on the next tick */ }
    };
    const t = window.setInterval(tick, 4000);
    return () => { stop = true; window.clearInterval(t); };
  }, [conversationId]);

  async function send() {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true); setErr("");
    const r = await sendMessageAction(conversationId, body);
    if (r.ok) {
      const m: ChatMessage = { id: r.id, senderUserId: meId, body, createdAt: r.createdAt, mine: true };
      setMsgs((cur) => (cur.some((x) => x.id === m.id) ? cur : [...cur, m]));
      if (m.createdAt > last.current) last.current = m.createdAt;
      setText("");
      if (r.reply) { // automated demo host: appears after a short "typing" pause
        const rep = r.reply;
        setTyping(true);
        window.setTimeout(() => {
          setMsgs((cur) => (cur.some((x) => x.id === rep.id) ? cur : [...cur, rep]));
          if (rep.createdAt > last.current) last.current = rep.createdAt;
          setTyping(false);
        }, 1300);
      }
    } else setErr(r.error);
    setSending(false);
  }

  return (
    <div className="flex h-[min(34rem,70vh)] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-surface p-4" aria-live="polite" aria-label="Conversation">
        {msgs.length === 0 && <p className="py-10 text-center text-sm text-muted">No messages yet. Say hello and ask about availability, price and viewing times.</p>}
        {msgs.map((m) => {
          const mine = m.senderUserId === meId;
          return (
            <div key={m.id} className={mine ? "flex justify-end" : "flex"}>
              <div className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm ${mine ? "bg-royal-600 text-white" : "bg-white text-ink shadow-card"}`}>
                {m.body}
                <p className={`mt-1 text-[10px] ${mine ? "text-white/70" : "text-muted"}`}>{new Date(m.createdAt).toLocaleString("en-ZA", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p>
              </div>
            </div>
          );
        })}
        {typing && <p className="text-xs italic text-muted" aria-live="polite">Sample Host is typing…</p>}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="border-t border-line bg-white p-3">
        {err && <p role="alert" className="mb-2 text-sm font-medium text-coral-700">{err}</p>}
        <div className="flex items-end gap-2">
          <label htmlFor="chat-input" className="sr-only">Type your reply</label>
          <textarea id="chat-input" value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={2000} placeholder="Type here. Enter to send, Shift+Enter for a new line."
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} className="field min-h-12 flex-1 resize-none py-2 text-sm" />
          <button type="submit" disabled={sending || !text.trim()} aria-label="Send" className="btn btn-primary !min-h-12 !px-4 disabled:opacity-60">{sending ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Send size={18} aria-hidden />}</button>
        </div>
      </form>
    </div>
  );
}

export function CopyButton({ value, label = "Copy link" }: { value: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="btn btn-outline !min-h-10 !px-3 text-sm" onClick={async () => {
      try { await navigator.clipboard.writeText(value); setDone(true); window.setTimeout(() => setDone(false), 2000); } catch { window.prompt("Copy this link:", value); }
    }}>
      {done ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {done ? "Copied" : label}
    </button>
  );
}
