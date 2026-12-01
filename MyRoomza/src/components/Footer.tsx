import Link from "next/link";
import { Logo } from "./Logo";
import { legalLinks, site } from "@/config/site";
import { CookiePreferencesLink } from "./CookiePreferencesLink";

const cols = [
  { title: "Students", links: [
    { href: "/accommodation", label: "Find accommodation" }, { href: "/map", label: "Explore map" },
    { href: "/universities", label: "Universities & colleges" }, { href: "/provinces", label: "Provinces & cities" },
    { href: "/saved", label: "Saved residences" } ] },
  { title: "Providers", links: [
    { href: "/list-your-residence", label: "List your residence" }, { href: "/how-it-works", label: "How it works" },
    { href: "/legal/listing-rules", label: "Listing rules" }, { href: "/report", label: "Report a listing" } ] },
  { title: "Resources", links: [
    { href: "/tools/budget", label: "Budget calculator" },
    { href: "/demo-chat", label: "Try the demo chat" } ] },
  { title: "MyRoomza", links: [
    { href: "/about", label: "About us" }, { href: "/contact", label: "Contact us" }, { href: "/faq", label: "FAQ" },
    { href: "/safety", label: "Safety & fraud guidance" } ] },
];

export function Footer() {
  const social = Object.entries(site.social).filter(([, v]) => v) as [string, string][];
  return (
    <footer className="bg-navy-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_2fr]">
          <div>
            <Logo variant="light" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed">
              MyRoomza is a discovery platform that helps South African students find and contact student accommodation providers. Always verify a listing before paying anything.
            </p>
            <ul className="mt-5 space-y-1 text-sm">
              <li>Email: {site.contact.email ? <a className="underline" href={`mailto:${site.contact.email}`}>{site.contact.email}</a> : <span className="text-slate-400">Contact details to be supplied</span>}</li>
              {site.contact.phone && <li>Phone: <a className="underline" href={`tel:${site.contact.phone.replace(/\s/g, "")}`}>{site.contact.phone}</a></li>}
              {site.contact.address && <li>{site.contact.address}</li>}
            </ul>
            {social.length > 0 && (
              <ul className="mt-4 flex gap-4 text-sm">
                {social.map(([name, url]) => (
                  <li key={name}><a className="underline" href={url} rel="noopener noreferrer" target="_blank">{name}</a></li>
                ))}
              </ul>
            )}
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {cols.map((c) => (
              <div key={c.title}>
                <h2 className="text-sm font-bold uppercase tracking-wider text-white">{c.title}</h2>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {c.links.map((l) => <li key={l.href}><Link className="hover:text-white hover:underline" href={l.href}>{l.label}</Link></li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {legalLinks.map((l) => <li key={l.href}><Link className="hover:text-white hover:underline" href={l.href}>{l.label}</Link></li>)}
            <li><CookiePreferencesLink /></li>
          </ul>
          <p className="mt-4 text-xs text-slate-400">
            &copy; {new Date().getFullYear()} MyRoomza. Listings are supplied by accommodation providers. MyRoomza does not guarantee availability, safety or accuracy of any listing.
          </p>
          <p className="mt-1 text-xs text-slate-500">Sample photos on demo listings are illustrative stock images from the HomeSpace template by BootstrapMade.</p>
        </div>
      </div>
    </footer>
  );
}
