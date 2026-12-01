import { useState, type FormEvent } from "react";
import { site } from "../config/site";
import { track } from "../lib/track";
import { Reveal } from "./Chrome";

type State = { kind: "idle" } | { kind: "sending" } | { kind: "ok"; lead: boolean } | { kind: "err"; text: string };

export function EstimateForm() {
  const f = site.estimateForm;
  const c = site.company;
  const [state, setState] = useState<State>({ kind: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    setState({ kind: "sending" });
    // One event_id shared by the browser pixel and the server-side Events API call so Whop dedupes them.
    const eventId = track("estimate_requested", { service: data.serviceType, timeframe: data.timeframe });
    try {
      const res = await fetch("/api/estimate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...data, eventId }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.ok) throw new Error(body.error || "Something went wrong. Please call us.");
      setState({ kind: "ok", lead: !!body.leadCreated });
      form.reset();
    } catch (err) {
      setState({ kind: "err", text: err instanceof Error ? err.message : "Something went wrong. Please call us." });
    }
  }

  return (
    <section className="section dark" id="estimate">
      <div className="wrap est">
        <Reveal>
          <span className="kicker">Free estimate</span>
          <h2 style={{ margin: "14px 0 18px" }}>{f.title}</h2>
          <p className="lead">{f.text}</p>
          <div className="contact">
            <a href={`tel:${c.phoneHref}`}><i>☎</i>{c.phone}</a>
            <a href={`mailto:${c.email}`}><i>✉</i>{c.email}</a>
            <span style={{ display: "flex", gap: 12, alignItems: "center" }}><i style={{ width: 42, height: 42, borderRadius: "50%", background: "rgba(255,255,255,.1)", display: "grid", placeItems: "center", fontStyle: "normal" }}>⌂</i>{c.hours}</span>
          </div>
        </Reveal>
        <Reveal>
          <form className="card" onSubmit={onSubmit} noValidate={false}>
            <div className="row2">
              <label className="field">Full name<input name="fullName" autoComplete="name" required /></label>
              <label className="field">Phone<input name="phone" type="tel" autoComplete="tel" required inputMode="tel" /></label>
            </div>
            <label className="field">Email<input name="email" type="email" autoComplete="email" required /></label>
            <label className="field">Property address<input name="address" autoComplete="street-address" required placeholder="Street, city, ZIP" /></label>
            <div className="row2">
              <label className="field">Service
                <select name="serviceType" defaultValue="replacement">{f.serviceOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
              </label>
              <label className="field">Timeframe
                <select name="timeframe">{f.timeframes.map((t) => <option key={t}>{t}</option>)}</select>
              </label>
            </div>
            <label className="field">Anything we should know?<textarea name="notes" placeholder="Leaks, storm damage, roof age, insurance claim…" /></label>
            <input className="hp" name="honeypot" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <button className="btn btn-accent" disabled={state.kind === "sending"} style={{ justifyContent: "center" }}>
              {state.kind === "sending" ? "Sending…" : "Request an Estimate"}
            </button>
            {state.kind === "ok" && <div className="msg ok" role="status">Thanks — your request is in. We’ll call within one business day.</div>}
            {state.kind === "err" && <div className="msg err" role="alert">{state.text}</div>}
            <p className="fine">No spam, no obligation. By submitting you agree to be contacted about your estimate.</p>
          </form>
        </Reveal>
      </div>
    </section>
  );
}
