# 3–5 minute screen recording script
1. (0:00) Open the live URL. Scroll the hero video, About, Services, Process, Financing, Area, Reviews. Say: "one config file drives all of this."
2. (0:40) Click a service → modal. Open DevTools → Network/Events (or Whop dashboard → Events) and show `service_viewed`.
3. (1:10) Submit "Request an Estimate". Show success state, then the new lead in Whop dashboard → Leads, and `estimate_requested` firing.
4. (2:00) Pricing → "Pay $500 deposit". Show `deposit_started`. Pay with test card (sandbox) — also show Express (Apple/Google Pay) buttons and the Whop branding element. Complete step 2 (save card, nothing charged).
5. (3:00) Terminal: run the `curl` to `/api/final-invoice` with `autoCharge:true`. Show the invoice and the charge in the Whop dashboard. Repeat quickly with `autoCharge:false` to show the manual-pay email.
6. (4:00) Show `$149` and `$299` plans checkout quickly; show pixel events list. Close with the config file: change company name + a price, reload.
