# ROVEN Roofing — Whop Websites template

A premium, reusable roofing-company site for **Whop Websites** (Vite + React + TanStack Start).
Rebrand it by editing **one file**: `src/config/site.ts` (name, phone, copy, services, prices, cities, reviews, images).

## What's inside
| Area | Where |
|---|---|
| Hero with looping video (poster fallback), About + stats, Services (modal), Process, Financing callout, Service area, Reviews/trust, Pricing, Estimate form | `src/components/*`, `src/routes/index.tsx` |
| Checkout (Whop Elements): `ExpressCheckoutElement` + `CheckoutElement` + required `BrandingElement` | `src/routes/checkout.$plan.tsx` |
| Card-on-file at deposit: setup-mode checkout configuration (no charge) | `src/routes/api.checkout-config.ts` |
| Request an Estimate → Whop Leads API (+ server-side `lead` event, deduped with browser event) | `src/routes/api.estimate.ts` |
| Final balance → Whop Invoices API (auto-charge stored method **or** send for manual payment) | `src/routes/api.final-invoice.ts` |
| Custom pixel events `estimate_requested`, `service_viewed`, `deposit_started` | `src/lib/track.ts` + call sites |
| Plan creation (product + $149 / $500 / $299) | `scripts/setup-plans.mjs` |

## Set up
1. `whop apps init --app_type website` (creates the app + the official scaffold). Copy this repo's `src/`, `public/`, `scripts/` over it and merge `package.json` dependencies (`@whop/elements`, `@whop/elements-react`, `@tanstack/react-router`). Keep the generated `vite.config.ts` and `whop.app.json` if they differ from mine.
2. `npm install`
3. Create plans (sandbox first): `WHOP_API_ORIGIN=https://sandbox-api.whop.com WHOP_API_KEY=… WHOP_ACCOUNT_ID=biz_… npm run setup:plans` → writes `src/config/plans.json`.
4. Secrets: `whop apps secrets set --secret WHOP_ACCOUNT_ID=biz_… --secret WHOP_PRODUCT_ID=prod_… --secret ADMIN_TOKEN=<long random> --secret WHOP_API_KEY=<key with lead:manage, event:create, payment:charge, plan:create>`
   (the auto-injected app key may not carry every scope; the secret key is the safe route).
5. `npm run dev` → test → `npm run deploy`.

## Billing the final balance
```bash
curl -X POST https://<your-site>.whop.site/api/final-invoice \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H "content-type: application/json" \
  -d '{"email":"customer@example.com","customerName":"Dana Reyes","amount":8450,"description":"Final balance — 24 Oak St roof","autoCharge":true}'
```
`autoCharge:false` emails the invoice for manual payment instead.

## Apple Pay / Google Pay
Verify your deployed domain for wallets in your Whop dashboard payment-method-domain settings, otherwise the express buttons stay hidden.

## Hero video
`public/video/hero.mp4` is a placeholder motion clip generated from the supplied photos. Replace it with real drone/crew footage (H.264, 1080p+, 10–20 s, muted, < 8 MB). Source photos are ≤ 736 px, so they look soft on large screens — swap in full-resolution originals (`public/images/`) before launch.

## Verify these against the live API (written from docs, not run)
- Elements prop names (`checkoutConfiguration`, `onComplete`, `BrandingElement` inside `Checkout`) — `npm run typecheck` will flag any mismatch.
- `/leads` may require a `user_id`; the route falls back to the Events API `lead` and reports exactly which succeeded.
- `/invoices` creates a draft; if your account needs an explicit issue/send step, call it after creation in `api.final-invoice.ts`.
- `/payment_methods` lookup by email; or pass `paymentMethodId` explicitly.
- Live hosting is `*.whop.site` (Whop docs), not `whop.app`.

## Placeholders to replace
Phone, email, address, license no., reviews and review counts in `site.ts` are samples.
