"use client";

import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { demoReply } from "@/lib/demoReply";
import { Avatar } from "./Avatar";

type M = { id: number; mine: boolean; text: string; at: Date };
const STARTERS = ["How much is the rent?", "Is a deposit needed?", "Can I view the room?", "Is there Wi-Fi?", "Do you accept NSFAS?"];
const time = (d: Date) => d.toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" });

/** Works instantly for everyone: no account, no database. The Sample Host answers common questions automatically. */
const replyDelay = () => 900 + Math.random() * 700;

export function DemoChat() {
  const [msgs, setMsgs] = useState<M[]>([{ id: 0, mine: false, text: "Hi! I'm the Sample Host of Demo Hatfield House. Ask me anything about the room. (Automated demo, not a real host.)", at: new Date() }]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const idRef = useRef(1);
  const box = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => { const el = box.current; if (el) el.scrollTop = el.scrollHeight; }, [msgs, typing]);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  function send(raw: string) {
    const body = raw.trim().slice(0, 500);
    if (!body || typing) return;
    setMsgs((m) => [...m, { id: idRef.current++, mine: true, text: body, at: new Date() }]);
    setText("");
    setTyping(true);
    timer.current = window.setTimeout(() => {
      setMsgs((m) => [...m, { id: idRef.current++, mine: false, text: demoReply(body), at: new Date() }]);
      setTyping(false);
    }, replyDelay());
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <div className="flex items-center gap-3 border-b border-line bg-gradient-to-r from-navy-900 to-royal-700 px-4 py-3 text-white">
        <Avatar name="Sample Host" size={40} />
        <div className="min-w-0"><p className="font-bold leading-tight">Sample Host</p><p className="text-xs text-slate-200">Demo Hatfield House · replies instantly</p></div>
      </div>
      <div ref={box} className="h-80 space-y-2 overflow-y-auto bg-surface p-4" aria-live="polite" aria-label="Demo conversation">
        {msgs.map((m) => (
          <div key={m.id} className={m.mine ? "flex justify-end" : "flex"}>
            <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${m.mine ? "bg-royal-600 text-white" : "bg-white text-ink shadow-card"}`}>
              {m.text}<p className={`mt-1 text-[10px] ${m.mine ? "text-white/70" : "text-muted"}`}>{time(m.at)}</p>
            </div>
          </div>
        ))}
        {typing && <p className="text-xs italic text-muted">Sample Host is typing…</p>}
      </div>
      <div className="border-t border-line bg-white p-3">
        <ul className="mb-2 flex flex-wrap gap-1.5" aria-label="Suggested questions">
          {STARTERS.map((q) => <li key={q}><button type="button" onClick={() => send(q)} disabled={typing} className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 hover:border-royal-500 disabled:opacity-50">{q}</button></li>)}
        </ul>
        <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2">
          <label htmlFor="demo-input" className="sr-only">Type a message</label>
          <input id="demo-input" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Type a message…" autoComplete="off" className="field !min-h-11 flex-1 text-sm" />
          <button type="submit" disabled={typing || !text.trim()} aria-label="Send message" className="btn btn-primary !min-h-11 !px-4 disabled:opacity-60"><Send size={18} aria-hidden /></button>
        </form>
      </div>
    </div>
  );
}
