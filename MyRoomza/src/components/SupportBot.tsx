"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bot, Send, X } from "lucide-react";
import { faqs } from "@/content/faqs";
import { site } from "@/config/site";

type Msg = { from: "bot" | "me"; text: string; link?: { href: string; label: string } };

const STOP = new Set(["the", "a", "an", "is", "are", "do", "does", "how", "what", "can", "i", "my", "to", "of", "and", "or", "in", "on", "for", "it", "me", "you", "your", "with", "about"]);
const SYN: Record<string, string> = { pay: "payment", paying: "payment", cost: "price", costs: "price", cheap: "price", fee: "price", fees: "price", message: "chat", messages: "chat", talk: "chat", contact: "chat", invite: "refer", referral: "refer", referrals: "refer", landlord: "host", hosts: "host", students: "student", reviews: "review", rating: "ratings", stars: "ratings", scam: "safety", fraud: "safety", safe: "safety" };
const stem = (w: string) => { const s = SYN[w] ?? w; return s.length > 4 && s.endsWith("s") && !s.endsWith("ss") ? s.slice(0, -1) : s; };
const tokens = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w)).map(stem);

const SMALL_TALK: [RegExp, Msg][] = [
  [/^(hi|hello|hey|howzit|good (morning|afternoon|evening))\b/i, { from: "bot", text: "Hi! Ask me about searching, ratings, chat or safety, or tap a suggestion below." }],
  [/\b(thanks|thank you|cheers|ngiyabonga|enkosi)\b/i, { from: "bot", text: "You're welcome! Anything else I can help with?" }],
  [/\b(human|person|agent|someone|support|help me)\b/i, { from: "bot", text: "I'm automated, but the team reads every message sent through the contact page.", link: { href: "/contact", label: "Contact the team" } }],
  [/\b(demo|try).*(chat)|\bchat.*demo\b/i, { from: "bot", text: "You can try a demo chat with an automated Sample Host right now, no account needed.", link: { href: "/demo-chat", label: "Open the demo chat" } }],
];

/** Keyword scoring over the FAQ. Returns null when nothing matches well, so the bot never invents an answer. */
function answer(question: string): Msg | null {
  for (const [re, m] of SMALL_TALK) if (re.test(question.trim())) return m;
  const t = tokens(question);
  if (!t.length) return null;
  let bestScore = 0, bestIndex = -1;
  for (let i = 0; i < faqs.length; i++) {
    const f = faqs[i];
    const hay = new Set([...tokens(f.q), ...f.keywords]);
    const body = tokens(f.a);
    let score = 0;
    for (const w of t) { if (hay.has(w)) score += 3; else if (body.includes(w)) score += 1; else if ([...hay].some((h) => h.startsWith(w) || w.startsWith(h))) score += 1.5; }
    if (score > bestScore) { bestScore = score; bestIndex = i; }
  }
  if (bestIndex < 0 || bestScore < 3) return null;
  const f = faqs[bestIndex];
  const link = /report/i.test(f.q) ? { href: "/report", label: "Open the report form" } : /list my/i.test(f.q) ? { href: "/list-your-residence", label: "List your residence" } : undefined;
  return { from: "bot", text: f.a, link };
}

const QUICK = ["Try the demo chat", "How do ratings work?", "Can I chat with a host?", "How do I report a listing?", "Does MyRoomza take payments or deposits?"];

export function SupportBot() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([{ from: "bot", text: "Hi! I'm the MyRoomza help bot. I answer common questions about searching, reviews, chat and safety. I'm automated, not a live agent." }]);
  const [thinking, setThinking] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, open, thinking]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);

  if (path.startsWith("/admin") || path.startsWith("/messages/")) return null; // don't cover the chat composer or admin tools

  const ask = (q: string) => {
    const clean = q.trim().slice(0, 200);
    if (!clean) return;
    const a = answer(clean) ?? { from: "bot" as const, text: `I couldn't find a good answer to that. ${site.contact.email ? `You can email ${site.contact.email} or ` : "You can "}send the team a message from the contact page.`, link: { href: "/contact", label: "Contact us" } };
    setMsgs((m) => [...m, { from: "me", text: clean }]);
    setText("");
    setThinking(true);
    window.setTimeout(() => { setMsgs((m) => [...m, a]); setThinking(false); }, 450);
  };

  // Sits above the mobile bottom nav (and the listing action bar on residence pages); below the cookie banner and menus.
  const mobileBottom = path.startsWith("/residences/") ? "bottom-[calc(8.75rem+env(safe-area-inset-bottom))]" : "bottom-[calc(5rem+env(safe-area-inset-bottom))]";
  return (
    <div className={`fixed right-3 z-[45] ${mobileBottom} lg:bottom-6 lg:right-6`}>
      {open && (
        <div role="dialog" aria-label="MyRoomza help" className="mb-3 flex max-h-[min(30rem,70vh)] w-[min(22rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-panel">
          <div className="flex items-center justify-between bg-gradient-to-r from-navy-900 to-royal-700 px-4 py-3 text-white">
            <p className="flex items-center gap-2 font-bold"><Bot size={18} aria-hidden /> MyRoomza help</p>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close help" className="rounded-full p-1.5 hover:bg-white/15"><X size={18} aria-hidden /></button>
          </div>
          <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto bg-surface p-3 text-sm" aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={m.from === "me" ? "flex justify-end" : "flex"}>
                <div className={`max-w-[85%] rounded-2xl px-3 py-2 ${m.from === "me" ? "bg-royal-600 text-white" : "bg-white text-ink shadow-card"}`}>
                  <p>{m.text}</p>
                  {m.link && <Link href={m.link.href} className="mt-1.5 inline-block font-semibold text-royal-700 underline" onClick={() => setOpen(false)}>{m.link.label}</Link>}
                </div>
              </div>
            ))}
            {thinking && <p className="text-xs italic text-muted">Typing…</p>}
            <div ref={end} />
          </div>
          <ul className="flex gap-1.5 overflow-x-auto border-t border-line bg-white px-2.5 py-2" aria-label="Suggested questions">
            {QUICK.map((q) => <li key={q} className="shrink-0"><button type="button" onClick={() => ask(q)} className="whitespace-nowrap rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 hover:border-royal-500">{q}</button></li>)}
          </ul>
          <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="flex gap-2 bg-white px-2.5 pb-2.5">
            <label htmlFor="mr-help-q" className="sr-only">Ask a question</label>
            <input id="mr-help-q" ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={200} placeholder="Ask a question…" className="field !min-h-10 flex-1 !py-1.5 text-sm" autoComplete="off" />
            <button type="submit" aria-label="Send question" className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-royal-600 text-white hover:bg-royal-700"><Send size={17} aria-hidden /></button>
          </form>
          <p className="border-t border-line bg-white px-3 py-2 text-center text-xs text-muted">Need a person? <Link href="/contact" className="font-semibold text-royal-700 underline" onClick={() => setOpen(false)}>Contact us</Link></p>
        </div>
      )}
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? "Close help chat" : "Open help chat"}
        className="ml-auto flex size-12 items-center justify-center rounded-full bg-gradient-to-br from-royal-600 to-navy-900 text-white shadow-panel ring-2 ring-white transition hover:scale-105 lg:size-14">
        {open ? <X size={22} aria-hidden /> : <Bot size={24} aria-hidden />}
      </button>
    </div>
  );
}
