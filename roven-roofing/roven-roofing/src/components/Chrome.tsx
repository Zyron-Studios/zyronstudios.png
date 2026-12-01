import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { site } from "../config/site";

const links = [
  ["Services", "/#services"],
  ["Process", "/#process"],
  ["Financing", "/#financing"],
  ["Reviews", "/#reviews"],
  ["Pricing", "/#pricing"],
] as const;

export function Header({ solid = false }: { solid?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <header className={`hdr${solid ? " solid" : ""}`}>
      <div className="wrap">
        <Link to="/" className="logo">{site.company.name}</Link>
        <nav className={`nav${open ? " open" : ""}`} onClick={() => setOpen(false)}>
          {links.map(([l, h]) => (
            <a key={l} href={h}>{l}</a>
          ))}
        </nav>
        <a className="btn" href={`tel:${site.company.phoneHref}`}>{site.company.phone}</a>
        <button className="menu-btn" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? "✕" : "☰"}</button>
      </div>
    </header>
  );
}

export function Footer() {
  const c = site.company;
  return (
    <footer className="ftr">
      <div className="wrap">
        <div className="cols">
          <div>
            <span className="logo">{c.name}</span>
            <p className="lead" style={{ fontSize: 15 }}>{c.tagline} Licensed and insured roofing across Greater Austin.</p>
          </div>
          <div><h4>Services</h4><ul>{site.services.map((s) => <li key={s.key}><a href="/#services">{s.title}</a></li>)}</ul></div>
          <div><h4>Company</h4><ul><li><a href="/#process">Process</a></li><li><a href="/#reviews">Reviews</a></li><li><a href="/#pricing">Pricing</a></li><li><a href="/#estimate">Free estimate</a></li></ul></div>
          <div><h4>Contact</h4><ul><li><a href={`tel:${c.phoneHref}`}>{c.phone}</a></li><li><a href={`mailto:${c.email}`}>{c.email}</a></li><li>{c.address}</li><li>{c.hours}</li></ul></div>
        </div>
        <div className="base"><span>© {new Date().getFullYear()} {c.legalName}. {c.license}</span><span>Payments secured by Whop</span></div>
      </div>
    </footer>
  );
}

/** Fades children in once on scroll. */
export function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return setOn(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setOn(true), io.disconnect()), { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`rv${on ? " in" : ""} ${className}`}>{children}</div>;
}
