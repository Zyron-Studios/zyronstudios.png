import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How MyRoomza works",
  description: "How students find and contact student accommodation on MyRoomza, and how providers list residences.",
  alternates: { canonical: "/how-it-works" },
};

const steps = {
  Students: [
    ["Search", "Choose a city, suburb or institution and set your budget."],
    ["Compare", "Review photos, prices, room types, facilities and location."],
    ["Contact", "Use the provider's contact options to ask questions and arrange viewings."],
  ],
  Providers: [
    ["Create an account", "Tell us about your business and accept the provider terms."],
    ["Build your listing", "Add rooms, prices, facilities, photos and a map location."],
    ["Submit for review", "Our team checks the listing before it is published."],
  ],
};

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-extrabold text-navy-900 sm:text-4xl">How MyRoomza works</h1>
      <p className="mt-3 max-w-2xl text-muted">MyRoomza is a discovery platform. You deal directly with the accommodation provider, and MyRoomza does not handle rent or deposits.</p>
      {Object.entries(steps).map(([who, list]) => (
        <section key={who} className="mt-10" aria-labelledby={`h-${who}`}>
          <h2 id={`h-${who}`} className="text-xl font-bold text-navy-900">For {who.toLowerCase()}</h2>
          <ol className="mt-4 grid gap-4 md:grid-cols-3">
            {list.map(([t, d], i) => (
              <li key={t} className="card p-5">
                <span className="flex size-9 items-center justify-center rounded-full bg-royal-600 font-bold text-white" aria-hidden>{i + 1}</span>
                <h3 className="mt-3 font-bold text-navy-900">{t}</h3><p className="mt-1 text-sm text-muted">{d}</p>
              </li>
            ))}
          </ol>
        </section>
      ))}
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Link href="/accommodation" className="btn btn-primary">Find accommodation</Link>
        <Link href="/list-your-residence" className="btn btn-accent">List your residence</Link>
      </div>
    </div>
  );
}
