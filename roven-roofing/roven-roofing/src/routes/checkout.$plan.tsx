import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { loadWhop } from "@whop/elements";
import { BrandingElement, Checkout, CheckoutElement, ExpressCheckoutElement, WhopElements } from "@whop/elements-react";
import { Footer, Header } from "../components/Chrome";
import { money, site, type PlanKey } from "../config/site";
import { track } from "../lib/track";

export const Route = createFileRoute("/checkout/$plan")({
  beforeLoad: ({ params }) => {
    if (!(params.plan in site.plans)) throw notFound();
  },
  component: CheckoutPage,
});

const elements = typeof window !== "undefined" ? loadWhop() : undefined;

function CheckoutPage() {
  const { plan: key } = Route.useParams() as { plan: PlanKey };
  const plan = site.plans[key];
  const configured = plan.id && !plan.id.includes("REPLACE_ME");
  const isDeposit = key === "deposit";
  const [paid, setPaid] = useState(false);
  const [saved, setSaved] = useState(false);
  const started = useRef(false);

  // `deposit_started` — fires once when a visitor begins the deposit checkout.
  useEffect(() => {
    if (isDeposit && !started.current) {
      started.current = true;
      track("deposit_started", { plan_id: plan.id, value: plan.price, currency: "USD" });
    }
  }, [isDeposit, plan.id, plan.price]);

  const returnUrl = typeof window !== "undefined" ? `${window.location.origin}/checkout/${key}?done=1` : undefined;

  return (
    <>
      <Header solid />
      <main className="co" style={{ background: "var(--bg)" }}>
        <div className="wrap">
          <Link to="/" hash="pricing" className="back">← Back to pricing</Link>
          <div className="co-grid" style={{ marginTop: 20 }}>
            <aside className="co-summary">
              <span className="kicker" style={{ color: "rgba(255,255,255,.6)" }}>{site.company.name}</span>
              <h1 style={{ fontSize: 34 }}>{plan.name}</h1>
              <div className="p">{money(plan.price)}</div>
              <p style={{ color: "rgba(255,255,255,.7)" }}>{plan.description}</p>
              <ul style={{ listStyle: "none", display: "grid", gap: 8, fontSize: 14 }}>
                {plan.features.map((f) => <li key={f}><span style={{ color: "var(--accent)", marginRight: 8 }}>✓</span>{f}</li>)}
              </ul>
              {isDeposit && <p style={{ fontSize: 13, color: "rgba(255,255,255,.55)" }}>After your deposit you’ll securely keep a card on file. It is only charged for the final balance once the job passes your walk-through — and only after we send you an invoice.</p>}
            </aside>

            <section className="co-panel">
              {!configured ? (
                <div className="msg err">This plan isn’t connected yet. Run <code>npm run setup:plans</code> to create the Whop plans, then redeploy.</div>
              ) : !paid ? (
                <WhopElements elements={elements as any}>
                  {isDeposit && <span className="steps-badge">Step 1 of 2 · Pay deposit</span>}
                  {/* Wallets (Apple Pay / Google Pay). Whop documents Express and Checkout elements as alternatives on ONE handle, so each gets its own handle with identical options. */}
                  <Checkout plan={plan.id} returnUrl={returnUrl} metadata={{ plan: key, source: "website" }} onComplete={() => setPaid(true)}>
                    <ExpressCheckoutElement />
                  </Checkout>
                  <div className="divider">or pay by card</div>
                  <Checkout plan={plan.id} returnUrl={returnUrl} metadata={{ plan: key, source: "website" }} onComplete={() => setPaid(true)}>
                    <CheckoutElement />
                    <BrandingElement />
                  </Checkout>
                </WhopElements>
              ) : isDeposit && !saved ? (
                <SaveCard onDone={() => setSaved(true)} />
              ) : (
                <div style={{ display: "grid", gap: 14 }}>
                  <span className="steps-badge">{isDeposit ? "All set" : "Payment received"}</span>
                  <h2 style={{ fontSize: 36 }}>Thank you!</h2>
                  <p className="lead">
                    {isDeposit ? "Your deposit is paid and your card is saved for the final balance. A project manager will confirm your install date shortly." : "Your payment went through. A receipt is on its way to your email, and we’ll be in touch to schedule your visit."}
                  </p>
                  <Link className="btn btn-dark" to="/" style={{ justifySelf: "start" }}>Back to home</Link>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

/** Step 2 of the deposit flow: SETUP-mode checkout — saves a card with Whop, charges nothing. */
function SaveCard({ onDone }: { onDone: () => void }) {
  const [cfg, setCfg] = useState<string | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    fetch("/api/checkout-config", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({}) })
      .then((r) => r.json())
      .then((b) => (b.id ? setCfg(b.id) : setErr(b.error || "Could not start card setup")))
      .catch(() => setErr("Could not start card setup"));
  }, []);

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <span className="steps-badge">Step 2 of 2 · Keep a card on file</span>
      <h2 style={{ fontSize: 30 }}>Deposit received — one last step</h2>
      <p className="lead" style={{ fontSize: 15 }}>Save a card for your final balance. Nothing is charged now.</p>
      {err && <div className="msg err">{err}</div>}
      {cfg && (
        <WhopElements elements={elements as any}>
          <Checkout checkoutConfiguration={cfg} onComplete={() => onDone()}>
            <CheckoutElement />
            <BrandingElement />
          </Checkout>
        </WhopElements>
      )}
      <button className="back" style={{ justifySelf: "start" }} onClick={onDone}>Skip for now</button>
    </div>
  );
}
