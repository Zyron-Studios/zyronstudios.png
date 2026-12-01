import { useEffect, useRef, useState } from "react";
import { site } from "../config/site";

export function Hero() {
  const h = site.hero;
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // Autoplay can be blocked (data saver / low-power); fall back to the poster rather than a black box.
    ref.current?.play().catch(() => setFailed(true));
  }, []);

  return (
    <section className="hero" id="top">
      <div className="hero-card">
        {failed ? (
          <img className="poster" src={h.poster} alt="" />
        ) : (
          <video ref={ref} src={h.video} poster={h.poster} autoPlay muted loop playsInline preload="auto" onError={() => setFailed(true)} aria-hidden="true" />
        )}
        <div className="hero-word" aria-hidden="true">{site.company.name}</div>
        <div className="hero-in">
          <div>
            <span className="eyebrow"><i />{h.eyebrow}</span>
            <h1>{h.headline[0]}<br /><em>{h.headline[1]}</em></h1>
          </div>
          <div className="hero-side">
            <p>{h.sub}</p>
            <div className="hero-cta">
              <a className="btn btn-accent" href={h.cta.href}>{h.cta.label}<span className="arr">↗</span></a>
              <a className="btn btn-ghost" href={h.secondary.href}>{h.secondary.label}</a>
            </div>
            <div className="hero-trust">{site.reviews.trust.slice(0, 3).map((t) => <span key={t}>{t}</span>)}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
