import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { site, money, type PlanKey } from "../config/site";
import { track } from "../lib/track";
import { Reveal } from "./Chrome";

type Service = (typeof site.services)[number];

export function About() {
  const i = site.intro;
  return (
    <section className="section" id="about">
      <div className="wrap">
        <Reveal>
          <div className="intro">
            <span className="kicker">{i.kicker}</span>
            <p className="statement">{i.statement}</p>
          </div>
        </Reveal>
        <Reveal>
          <div className="intro-grid">
            <div className="stats">
              {i.stats.map((s) => (
                <div className="stat" key={s.label}><b>{s.value}</b><span>{s.label}</span></div>
              ))}
            </div>
            <div className="photo-pair">
              <img src="/images/crew-aerial.jpg" alt="Roofing crew installing shingles on a suburban home" loading="lazy" />
              <img src="/images/crew-sunset.jpg" alt="Two roofers working at sunset" loading="lazy" />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Services() {
  const [active, setActive] = useState<Service | null>(null);
  const open = (s: Service) => {
    setActive(s);
    track("service_viewed", { service: s.key, service_name: s.title, price_label: s.price });
  };
  useEffect(() => {
    if (!active) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setActive(null);
    document.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", k);
      document.body.style.overflow = "";
    };
  }, [active]);

  return (
    <section className="section" id="services" style={{ paddingTop: 20 }}>
      <div className="wrap">
        <Reveal>
          <div className="head-row">
            <div><span className="kicker">Our services</span><h2 style={{ marginTop: 14 }}>Everything your roof needs.</h2></div>
            <p className="lead">From a single leak to a full tear-off, one crew handles it — with clear pricing before work begins.</p>
          </div>
        </Reveal>
        <Reveal>
          <div className="services">
            {site.services.map((s) => (
              <button key={s.key} className="svc" onClick={() => open(s)} aria-haspopup="dialog">
                <div className="svc-img"><img src={s.image} alt={s.title} loading="lazy" /></div>
                <div className="svc-body">
                  <h3>{s.title}</h3>
                  <p>{s.blurb}</p>
                  <div className="svc-foot"><span className="price">{s.price}</span><span className="go" aria-hidden>↗</span></div>
                </div>
              </button>
            ))}
          </div>
        </Reveal>
      </div>

      {active && (
        <div className="modal" role="dialog" aria-modal="true" aria-label={active.title} onClick={() => setActive(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" aria-label="Close" onClick={() => setActive(null)}>✕</button>
            <img src={active.image} alt="" />
            <div className="modal-body">
              <span className="kicker">{active.priceNote}</span>
              <h3>{active.title}</h3>
              <p className="lead" style={{ fontSize: 16 }}>{active.detail}</p>
              <ul>{active.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 6 }}>
                <a className="btn btn-accent" href="#estimate" onClick={() => setActive(null)}>Request an Estimate</a>
                <Link className="btn btn-line" to="/checkout/$plan" params={{ plan: active.plan }}>{active.price}</Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export function Process() {
  const p = site.process;
  return (
    <section className="section dark" id="process">
      <div className="wrap process">
        <Reveal>
          <span className="kicker">How it works</span>
          <h2 style={{ margin: "14px 0 0" }}>{p.title}</h2>
          <div className="steps">
            {p.steps.map((s, i) => (
              <div className="step" key={s.title}><b>0{i + 1}</b><div><h3>{s.title}</h3><p>{s.text}</p></div></div>
            ))}
          </div>
          <div className="materials">{site.materials.items.map((m) => <span className="pill" key={m}>{m}</span>)}</div>
        </Reveal>
        <Reveal>
          <div className="stack">
            <img className="rounded-img" src={p.image} alt="Aerial view of a roofing crew at work" loading="lazy" />
            <img className="rounded-img float" src={site.materials.image} alt="New roof framing beside a brick chimney" loading="lazy" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Financing() {
  const f = site.financing;
  return (
    <section className="section" id="financing">
      <Reveal>
        <div className="fin">
          <div>
            <span className="kicker">Financing</span>
            <h2>{f.headline}</h2>
            <p>{f.text}</p>
            <a className="btn" href={f.cta.href}>{f.cta.label} →</a>
          </div>
          <div className="badges">{f.badges.map((b) => <div key={b}>{b}</div>)}</div>
        </div>
      </Reveal>
    </section>
  );
}

export function ServiceArea() {
  const a = site.serviceArea;
  return (
    <section className="section" id="area" style={{ paddingTop: 0 }}>
      <div className="wrap area">
        <Reveal><img className="rounded-img" src={a.image} alt="Roofers working at sunset over a neighborhood" loading="lazy" /></Reveal>
        <Reveal>
          <span className="kicker">Service area</span>
          <h2 style={{ margin: "14px 0 18px" }}>{a.title}</h2>
          <p className="lead">{a.text}</p>
          <div className="cities">{a.cities.map((c) => <span key={c}>{c}, TX</span>)}</div>
        </Reveal>
      </div>
    </section>
  );
}

export function Reviews() {
  const r = site.reviews;
  return (
    <section className="section" id="reviews" style={{ paddingTop: 20 }}>
      <div className="wrap">
        <Reveal>
          <div className="head-row">
            <div><span className="kicker">Reviews</span><h2 style={{ marginTop: 14 }}>Trusted by your neighbors.</h2></div>
            <div className="rating"><b>{r.rating}</b><div><div className="stars">★★★★★</div><small style={{ color: "var(--muted)" }}>{r.count} verified reviews</small></div></div>
          </div>
        </Reveal>
        <Reveal>
          <div className="reviews">
            {r.items.map((x) => (
              <figure className="review" key={x.name}>
                <div className="stars">{"★".repeat(x.stars)}</div>
                <blockquote><p>“{x.text}”</p></blockquote>
                <figcaption className="who"><i>{x.name[0]}</i><div><b>{x.name}</b><small>{x.place}, TX</small></div></figcaption>
              </figure>
            ))}
          </div>
          <div className="trust">{r.trust.map((t) => <span key={t}>{t}</span>)}</div>
        </Reveal>
      </div>
    </section>
  );
}

export function Pricing() {
  return (
    <section className="section" id="pricing" style={{ paddingTop: 40 }}>
      <div className="wrap">
        <Reveal>
          <div className="head-row">
            <div><span className="kicker">Pricing</span><h2 style={{ marginTop: 14 }}>{site.pricing.title}</h2></div>
            <p className="lead">{site.pricing.text}</p>
          </div>
        </Reveal>
        <Reveal>
          <div className="plans">
            {(Object.keys(site.plans) as PlanKey[]).map((k) => {
              const p = site.plans[k];
              const featured = "featured" in p && p.featured;
              return (
                <div className={`plan${featured ? " featured" : ""}`} key={k}>
                  {featured && <span className="tag">Most popular</span>}
                  <h3>{p.name}</h3>
                  <div className="p">{money(p.price)}<small>{p.cadence}</small></div>
                  <p>{p.description}</p>
                  <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
                  <Link className={`btn ${featured ? "btn-accent" : "btn-dark"}`} to="/checkout/$plan" params={{ plan: k }}>{p.cta}</Link>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
