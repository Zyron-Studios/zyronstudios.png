/* ZYRON demo site — plain JS, no build step. Open index.html directly.
 * CONFIG below is the single place for services / plans / cities. */
const CONFIG = {
  cities: ["Austin","Round Rock","Cedar Park","Georgetown","Pflugerville","Leander","Lakeway","Bee Cave","Dripping Springs","Kyle","Buda","San Marcos"],
  services: [
    { key: "repair", title: "Roof Repair", price: "From $299", note: "Flat-rate maintenance visit", image: "images/dormer-sky.jpg", plan: "maintenance",
      blurb: "Leaks, missing shingles, flashing and storm damage fixed fast.",
      detail: "A technician locates the source of the problem, repairs it the same visit when possible, and photographs everything. Our $299 maintenance visit covers up to two hours of labor and minor materials.",
      bullets: ["Leak tracing & sealing","Shingle, flashing & vent repair","Photo report with every visit","Workmanship warranty"] },
    { key: "replacement", title: "Roof Replacement", price: "Deposit from $500", note: "Fixed-price quotes, balance on completion", image: "images/crew-nailgun.jpg", plan: "deposit",
      blurb: "Full tear-off and install with architectural shingle, metal or tile.",
      detail: "After a free on-site estimate you get a fixed price in writing. A $500 deposit books your crew and your install date; the remaining balance is invoiced when the job passes final inspection.",
      bullets: ["Complete tear-off & decking check","Manufacturer-backed materials","Magnetic nail sweep & full cleanup","Financing available"] },
    { key: "inspection", title: "Roof Inspection", price: "$149", note: "Flat fee, credited toward any project", image: "images/inspection-overhead.jpg", plan: "inspection",
      blurb: "A full written inspection for buyers, sellers and storm claims.",
      detail: "Drone and on-roof inspection with a written condition report, remaining-life estimate and prioritized repair list. The $149 fee is credited toward any repair or replacement you book within 60 days.",
      bullets: ["On-roof + drone imagery","Insurance-ready photo report","Remaining-life estimate","Fee credited to your project"] },
  ],
  plans: {
    inspection:  { name: "Roof Inspection",   price: 149, cadence: "one-time", desc: "Full written inspection, credited toward any project.", features: ["On-roof + drone imagery","Written condition report","Remaining-life estimate","Credited toward your project"], cta: "Book inspection" },
    deposit:     { name: "Project Deposit",   price: 500, cadence: "one-time", desc: "Reserve your crew and install date. Balance billed after completion.", features: ["Holds your install date","Applied to your final price","Card saved securely for the final balance","Financing options at checkout"], cta: "Pay $500 deposit", featured: true },
    maintenance: { name: "Maintenance Visit", price: 299, cadence: "flat rate", desc: "Repair visit with up to 2 hours labor and minor materials.", features: ["Leak & flashing repair","Debris & gutter-line clearing","Photo report","Workmanship warranty"], cta: "Book repair visit" },
  },
};

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const money = (n) => "$" + n.toLocaleString("en-US");

/* ---------- tracking: real Whop pixel if present, always mirrored in the demo panel ---------- */
function track(name, props = {}) {
  const event_id = (crypto.randomUUID && crypto.randomUUID()) || String(Date.now());
  try { window.whop && window.whop.track && window.whop.track(name, { ...props, event_id }); } catch (e) {}
  const list = $("#eventList");
  if (list.firstElementChild && list.firstElementChild.style.opacity) list.innerHTML = "";
  const row = document.createElement("div");
  row.className = "e";
  row.innerHTML = `<i>${esc(name)}</i> ${esc(JSON.stringify(props))}`;
  list.prepend(row);
  console.log("[track]", name, props);
  return event_id;
}

/* ---------- header / static bits ---------- */
$("#yr").textContent = new Date().getFullYear();
$("#menu").addEventListener("click", () => {
  const nav = $("#nav"), open = nav.classList.toggle("open");
  $("#menu").setAttribute("aria-expanded", open); $("#menu").textContent = open ? "✕" : "☰";
});
$("#nav").addEventListener("click", () => { $("#nav").classList.remove("open"); $("#menu").textContent = "☰"; });
$("#evToggle").addEventListener("click", () => {
  const on = $("#events").classList.toggle("on");
  $("#evToggle").textContent = on ? "Hide events" : "Show events";
});
$("#cities").innerHTML = CONFIG.cities.map((c) => `<span>${esc(c)}, TX</span>`).join("");

// video fallback: poster if autoplay is blocked
const hv = $("#heroVideo");
hv.play && hv.play().catch(() => hv.removeAttribute("autoplay"));

// header solid on scroll (logo stays readable over light sections)
const hdr = $(".hdr");
addEventListener("scroll", () => hdr.classList.toggle("solid", scrollY > innerHeight * 0.85), { passive: true });

// reveal on scroll
const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 }) : null;
document.querySelectorAll(".rv").forEach((el) => (io ? io.observe(el) : el.classList.add("in")));

/* ---------- services ---------- */
$("#serviceGrid").innerHTML = CONFIG.services.map((s, i) => `
  <button class="svc" data-i="${i}" aria-haspopup="dialog">
    <div class="svc-img"><img src="${s.image}" alt="${esc(s.title)}" loading="lazy"></div>
    <div class="svc-body"><h3>${esc(s.title)}</h3><p>${esc(s.blurb)}</p>
      <div class="svc-foot"><span class="price">${esc(s.price)}</span><span class="go" aria-hidden="true">↗</span></div></div>
  </button>`).join("");
$("#serviceGrid").addEventListener("click", (e) => {
  const b = e.target.closest(".svc"); if (!b) return;
  const s = CONFIG.services[+b.dataset.i];
  track("service_viewed", { service: s.key, service_name: s.title, price_label: s.price });
  openModal(`
    <img src="${s.image}" alt="">
    <div class="modal-body">
      <span class="kicker">${esc(s.note)}</span><h3>${esc(s.title)}</h3>
      <p class="lead" style="font-size:16px">${esc(s.detail)}</p>
      <ul>${s.bullets.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">
        <a class="btn btn-accent" href="#estimate" data-close>Request an Estimate</a>
        <button class="btn btn-line" data-checkout="${s.plan}">${esc(s.price)}</button>
      </div>
    </div>`);
});

/* ---------- pricing ---------- */
$("#plans").innerHTML = Object.entries(CONFIG.plans).map(([k, p]) => `
  <div class="plan${p.featured ? " featured" : ""}">
    ${p.featured ? '<span class="tag">Most popular</span>' : ""}
    <h3>${esc(p.name)}</h3>
    <div class="p">${money(p.price)}<small>${esc(p.cadence)}</small></div>
    <p>${esc(p.desc)}</p>
    <ul>${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
    <button class="btn ${p.featured ? "btn-accent" : "btn-dark"}" data-checkout="${k}">${esc(p.cta)}</button>
  </div>`).join("");

/* ---------- modal ---------- */
function openModal(inner, cls = "") {
  closeModal();
  const host = $("#modalHost");
  host.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="modal-card ${cls}"><button class="modal-close" aria-label="Close" data-close>✕</button>${inner}</div></div>`;
  document.body.style.overflow = "hidden";
}
function closeModal() { $("#modalHost").innerHTML = ""; document.body.style.overflow = ""; }
document.addEventListener("keydown", (e) => e.key === "Escape" && closeModal());
document.addEventListener("click", (e) => {
  if (e.target.matches(".modal") || e.target.closest("[data-close]")) closeModal();
  const c = e.target.closest("[data-checkout]");
  if (c) openCheckout(c.dataset.checkout);
});

/* ---------- demo checkout (UI of the real Whop Elements checkout; no payment is taken) ---------- */
function openCheckout(key) {
  const p = CONFIG.plans[key];
  if (key === "deposit") track("deposit_started", { plan: key, value: p.price, currency: "USD" });
  openModal(`
    <div class="modal-body" style="background:var(--ink);color:#fff">
      <span class="kicker" style="color:rgba(255,255,255,.6)">ZYRON</span>
      <h3>${esc(p.name)}</h3><div class="p" style="font-size:56px;font-weight:800;letter-spacing:-.05em">${money(p.price)}</div>
      <p style="color:rgba(255,255,255,.7)">${esc(p.desc)}</p>
      <ul>${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
    </div>
    <div class="modal-body pay-box" id="payPane">
      ${key === "deposit" ? '<span class="steps-badge">Step 1 of 2 · Pay deposit</span>' : ""}
      <div class="wallets"><div class="wallet"> Pay</div><div class="wallet g">G Pay</div></div>
      <div class="divider">or pay by card</div>
      <label class="field">Email<input type="email" placeholder="you@example.com" id="payEmail"></label>
      <label class="field">Card number<input inputmode="numeric" placeholder="4242 4242 4242 4242" value="4242 4242 4242 4242"></label>
      <div class="row2"><label class="field">Expiry<input placeholder="MM / YY" value="12 / 34"></label><label class="field">CVC<input placeholder="123" value="123"></label></div>
      <button class="btn btn-accent" id="payBtn" style="justify-content:center">Pay ${money(p.price)}</button>
      <div class="brandline"><span>Secured by Whop</span><span>Demo — no payment is taken</span></div>
    </div>`, "co-modal");
  $(".co-modal").style.gridTemplateColumns = "1fr 1.1fr";
  $("#payBtn").addEventListener("click", () => {
    $("#payBtn").disabled = true; $("#payBtn").textContent = "Processing…";
    setTimeout(() => (key === "deposit" ? saveCardStep() : done(key)), 900);
  });
}
function saveCardStep() {
  $("#payPane").innerHTML = `
    <span class="steps-badge">Step 2 of 2 · Keep a card on file</span>
    <h3 style="font-size:28px">Deposit received — one last step</h3>
    <p class="lead" style="font-size:15px">Save a card for your final balance. Nothing is charged now.</p>
    <label class="field">Card number<input value="4242 4242 4242 4242"></label>
    <div class="row2"><label class="field">Expiry<input value="12 / 34"></label><label class="field">CVC<input value="123"></label></div>
    <button class="btn btn-accent" id="saveBtn" style="justify-content:center">Save card (no charge)</button>
    <button class="back" id="skipBtn" style="justify-self:start">Skip for now</button>
    <div class="brandline"><span>Setup intent · Secured by Whop</span><span>Demo</span></div>`;
  $("#saveBtn").addEventListener("click", () => done("deposit"));
  $("#skipBtn").addEventListener("click", () => done("deposit"));
}
function done(key) {
  $("#payPane").innerHTML = `
    <span class="steps-badge">${key === "deposit" ? "All set" : "Payment received"}</span>
    <h3 style="font-size:34px">Thank you!</h3>
    <p class="lead" style="font-size:16px">${key === "deposit" ? "Your deposit is paid and your card is saved for the final balance. A project manager will confirm your install date shortly." : "Your payment went through. We'll be in touch to schedule your visit."}</p>
    <button class="btn btn-dark" data-close style="justify-self:start">Back to site</button>`;
}

/* ---------- estimate form (demo: validates, tracks, shows success) ---------- */
$("#estimateForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.currentTarget, d = Object.fromEntries(new FormData(f).entries()), msg = $("#estimateMsg");
  if (d.honeypot) return;
  if (!/^\S+@\S+\.\S+$/.test(d.email) || d.phone.replace(/\D/g, "").length < 10) {
    msg.innerHTML = '<div class="msg err" role="alert">Please enter a valid email and a phone number with at least 10 digits.</div>'; return;
  }
  const btn = $("#estimateBtn"); btn.disabled = true; btn.textContent = "Sending…";
  track("estimate_requested", { service: d.serviceType, timeframe: d.timeframe });
  setTimeout(() => {
    btn.disabled = false; btn.textContent = "Request an Estimate"; f.reset();
    msg.innerHTML = '<div class="msg ok" role="status">Thanks — your request is in (demo). We’d call within one business day.</div>';
  }, 700);
});
