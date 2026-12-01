/**
 * ONE FILE TO REBRAND THE WHOLE SITE.
 * Change the company, copy, services, prices, cities, reviews and images here.
 * Nothing else in /src hard-codes a name, price, phone number or city.
 *
 * Plan IDs live in ./plans.json and are written by `npm run setup:plans`.
 */
import plans from "./plans.json";

export type ServiceKey = "repair" | "replacement" | "inspection";
export type PlanKey = "inspection" | "deposit" | "maintenance";

export const site = {
  company: {
    name: "ROVEN",
    legalName: "ROVEN Roofing LLC",
    tagline: "Let's build a roof that lasts.",
    phone: "(512) 555-0142",
    phoneHref: "+15125550142",
    email: "hello@rovenroofing.example",
    address: "2100 S Congress Ave, Austin, TX 78704",
    license: "TX RCAT #00000 (placeholder)",
    hours: "Mon–Sat 7am – 6pm · 24/7 storm line",
    founded: 2009,
  },

  hero: {
    // Drop a real clip at public/video/hero.mp4 (H.264, 1080p+, 10–20s, no audio, <8MB). Poster shows until it loads.
    video: "/video/hero.mp4",
    poster: "/video/hero-poster.jpg",
    eyebrow: "Licensed & insured · Austin, TX",
    headline: ["Let's build a", "roof that lasts."],
    sub: "Repairs, full replacements and honest inspections from a crew that treats your home like their own.",
    cta: { label: "Request an Estimate", href: "#estimate" },
    secondary: { label: "See pricing", href: "#pricing" },
  },

  intro: {
    kicker: "About us",
    statement:
      "We provide expert roofing with real craftsmanship and reliable service. Whether you need a repair, a new installation or a second opinion, our crew is committed to a roof you never have to think about.",
    stats: [
      { value: "78%", label: "Of work from referrals & repeat clients" },
      { value: "120+", label: "Roofs completed every year" },
      { value: "30+", label: "Years of combined crew experience" },
      { value: "95%", label: "Five-star client satisfaction" },
    ],
  },

  services: [
    {
      key: "repair" as ServiceKey,
      title: "Roof Repair",
      price: "From $299",
      priceNote: "Flat-rate maintenance visit",
      image: "/images/dormer-sky.jpg",
      blurb: "Leaks, missing shingles, flashing and storm damage fixed fast.",
      detail:
        "A technician locates the source of the problem, repairs it the same visit when possible, and photographs everything. Our $299 maintenance visit covers up to two hours of labor and minor materials.",
      bullets: ["Leak tracing & sealing", "Shingle, flashing & vent repair", "Photo report with every visit", "Workmanship warranty"],
      plan: "maintenance" as PlanKey,
    },
    {
      key: "replacement" as ServiceKey,
      title: "Roof Replacement",
      price: "Deposit from $500",
      priceNote: "Fixed-price quotes, balance on completion",
      image: "/images/crew-nailgun.jpg",
      blurb: "Full tear-off and install with architectural shingle, metal or tile.",
      detail:
        "After a free on-site estimate you get a fixed price in writing. A $500 deposit books your crew and your install date; the remaining balance is invoiced when the job passes final inspection.",
      bullets: ["Complete tear-off & decking check", "Manufacturer-backed materials", "Magnetic nail sweep & full cleanup", "Financing available"],
      plan: "deposit" as PlanKey,
    },
    {
      key: "inspection" as ServiceKey,
      title: "Roof Inspection",
      price: "$149",
      priceNote: "Flat fee, credited toward any project",
      image: "/images/inspection-overhead.jpg",
      blurb: "A full written inspection for buyers, sellers and storm claims.",
      detail:
        "Drone and on-roof inspection with a written condition report, remaining-life estimate and prioritized repair list. The $149 fee is credited toward any repair or replacement you book within 60 days.",
      bullets: ["On-roof + drone imagery", "Insurance-ready photo report", "Remaining-life estimate", "Fee credited to your project"],
      plan: "inspection" as PlanKey,
    },
  ],

  process: {
    title: "A roof built right, start to finish",
    image: "/images/crew-aerial.jpg",
    secondaryImage: "/images/tile-detail.jpg",
    steps: [
      { title: "Free on-site estimate", text: "We measure, inspect and quote in writing — no pressure, no surprise add-ons." },
      { title: "Book with a deposit", text: "A $500 deposit holds your crew and install date. Pay securely online." },
      { title: "Precision install", text: "Licensed crews, quality materials and a clean job site every day." },
      { title: "Final walk-through", text: "Pay the balance only after you've approved the finished roof." },
    ],
  },

  materials: {
    title: "Built with materials that outlast the weather",
    image: "/images/framing-chimney.jpg",
    items: ["Architectural asphalt shingle", "Standing-seam metal", "Concrete & clay tile", "Synthetic underlayment & ice shield"],
  },

  financing: {
    headline: "Roof now. Pay over time.",
    text: "Split your project into monthly payments with flexible financing options shown at checkout — apply in minutes with no impact to your credit to see your options.",
    badges: ["Monthly payments", "Instant decision", "No prepayment penalty"],
    cta: { label: "Start my estimate", href: "#estimate" },
  },

  serviceArea: {
    title: "Proudly serving Greater Austin",
    text: "Our crews are based in Austin and travel within about 40 miles. Not sure we cover you? Ask — we usually can.",
    image: "/images/crew-sunset.jpg",
    cities: [
      "Austin", "Round Rock", "Cedar Park", "Georgetown", "Pflugerville", "Leander",
      "Lakeway", "Bee Cave", "Dripping Springs", "Kyle", "Buda", "San Marcos",
    ],
  },

  // Replace with real, attributable reviews before launch.
  reviews: {
    rating: 4.9,
    count: 312,
    items: [
      { name: "Marcus T.", place: "Cedar Park", text: "They found the leak two other roofers missed and fixed it that afternoon. Fair price and a spotless yard.", stars: 5 },
      { name: "Dana & Luis R.", place: "Round Rock", text: "Full replacement in two days. The crew was on time, careful and professional from the estimate to the final walk-through.", stars: 5 },
      { name: "Priya S.", place: "Austin", text: "The inspection report was so detailed our insurer approved the claim without a fight. Worth every dollar of the $149.", stars: 5 },
    ],
    trust: ["Licensed & insured", "GAF-certified installer", "BBB A+ rated", "Workmanship warranty"],
  },

  pricing: {
    title: "Simple, upfront pricing",
    text: "Three ways to get started today. Every payment is processed securely by Whop.",
  },

  plans: {
    inspection: {
      id: plans.inspection,
      name: "Roof Inspection",
      price: 149,
      cadence: "one-time",
      description: "Full written inspection, credited toward any project.",
      features: ["On-roof + drone imagery", "Written condition report", "Remaining-life estimate", "Credited toward your project"],
      cta: "Book inspection",
    },
    deposit: {
      id: plans.deposit,
      name: "Project Deposit",
      price: 500,
      cadence: "one-time",
      description: "Reserve your crew and install date. Balance billed after completion.",
      features: ["Holds your install date", "Applied to your final price", "Card saved securely for the final balance", "Financing options at checkout"],
      cta: "Pay $500 deposit",
      featured: true,
    },
    maintenance: {
      id: plans.maintenance,
      name: "Maintenance Visit",
      price: 299,
      cadence: "flat rate",
      description: "Repair visit with up to 2 hours labor and minor materials.",
      features: ["Leak & flashing repair", "Debris & gutter-line clearing", "Photo report", "Workmanship warranty"],
      cta: "Book repair visit",
    },
  },

  estimateForm: {
    title: "Request your free estimate",
    text: "Tell us about your roof. A project manager will call you within one business day.",
    timeframes: ["As soon as possible", "Within 30 days", "1–3 months", "Just researching"],
    serviceOptions: [
      { value: "repair", label: "Roof repair" },
      { value: "replacement", label: "Roof replacement" },
      { value: "inspection", label: "Roof inspection" },
    ],
  },

  images: {
    // Used by the footer & social cards.
    og: "/images/crew-nailgun.jpg",
  },
} as const;

export type Site = typeof site;
export const money = (n: number) => `$${n.toLocaleString("en-US")}`;
