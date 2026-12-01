# MyRoomza

South African student accommodation discovery platform: search, two map experiences, residence pages,
student accounts, a provider portal with a listing wizard, an admin moderation area, and draft legal pages.

## Stack
- Next.js 16 (App Router, server components and server actions), TypeScript, Tailwind CSS v4
- SQLite via Node's built-in `node:sqlite` (Node 24+). Schema in `src/server/schema.ts`, applied automatically on start.
- Leaflet + OpenStreetMap tiles, with `leaflet.markercluster` for the nationwide map
- Playwright for browser tests

## Run
```
npm install
Copy-Item .env.example .env.local      # macOS/Linux: cp .env.example .env.local
npm run dev                            # http://localhost:3000
npm run admin:create -- you@example.com "a-long-password" "Your Name"
```

## Checks
```
npm run typecheck
npm run lint
npm run build
npx playwright install chromium        # first time only
npm run test:e2e                       # builds must be current: run `npm run build` first
```
The e2e suite starts its own server on port 3200 with a throwaway database in `.e2e-data` and covers
the student, provider and admin journeys, Map A and Map B, cookie preferences, dead-link checks, and
desktop/mobile layout (overflow, bottom nav, filter drawer, list/map toggle).

## Structure
- `src/app` routes and server actions (`src/app/actions`), `src/components` UI
- `src/lib/repo.ts` data access for listings/locations; `src/server/*` auth, db, email, validation (server-only)
- `src/data` seed provinces, cities, institutions and fictional demo listings; `src/content` legal text and FAQs

## Security notes
- Passwords: scrypt with per-user salt. Sessions: random token in an httpOnly, SameSite=Lax cookie; only its hash is stored.
- Every provider/admin page and server action checks the role on the server. Admin actions are written to `audit_logs`.
- All SQL is parameterised. Uploads are type-checked by magic bytes, size-limited and served with `nosniff`.
- Login, registration, password reset, enquiries, reports and contact are rate-limited; public forms have a honeypot.

## Demo data
Demo listings, sample reviews and the sample host are fictional and labelled. Remove before launch:
`npm run db:clear-demo` (or start a fresh database with `SEED_DEMO=false`).

## Google and Apple sign-in
Both are built in. Without keys the buttons explain that they aren't switched on (in production) or open a labelled demo sign-in (in development).
Accounts are linked by verified email; if an unverified password account already exists for that email, its password and sessions are revoked first.

**Google** ([Google Cloud console](https://console.cloud.google.com/apis/credentials)): create an OAuth client ID of type *Web application*.
- Authorised redirect URI: `https://YOUR-DOMAIN/api/auth/google/callback` (and `http://localhost:3000/api/auth/google/callback` for local testing)
- Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

**Apple** ([Apple Developer](https://developer.apple.com/account/resources/identifiers/list), needs a paid membership): create a *Services ID* with Sign in with Apple enabled,
and a *Key* with Sign in with Apple. Apple only accepts https, so it can't be tested on localhost.
- Domain: `YOUR-DOMAIN`; Return URL: `https://YOUR-DOMAIN/api/auth/apple/callback`
- Set `APPLE_CLIENT_ID` (the Services ID), `APPLE_TEAM_ID`, `APPLE_KEY_ID`, and `APPLE_PRIVATE_KEY` (contents of the .p8 file; newlines may be written as `\n`).

## Going online (Docker)
```
docker build --build-arg NEXT_PUBLIC_SITE_URL=https://YOUR-DOMAIN -t myroomza .
docker run -p 3000:3000 -v myroomza-data:/data --env-file .env.production myroomza
docker exec -it <container> node scripts/create-admin.mjs you@example.com "a-long-password"
```
`NEXT_PUBLIC_*` values are compiled in at build time (pass them as `--build-arg`); secrets are read at run time.
The host must provide a persistent volume at `/data` and terminate HTTPS. `/api/health` is the health check.
The Dockerfile has not been test-built yet (Docker wasn't available on the development machine).
## Deploying
Needs a host with a persistent disk (SQLite file and uploaded photos live in `DATA_DIR`), e.g. a VPS, Render or Fly.io
with a volume. Serverless hosts without a persistent filesystem are not suitable without moving to Postgres and object storage.
Back up `DATA_DIR` regularly (copy the `.db` file while the app is stopped, or use `sqlite3 .backup`).
Set `NODE_ENV=production`, `NEXT_PUBLIC_SITE_URL`, email keys and a commercial map tile URL. Do not set `OAUTH_DEMO`.

## Still needed before launch
- Real business details (legal entity, contact email/phone, address, Information Officer) in the env vars above
- Legal review of every page under `/legal` by a qualified South African legal professional (all marked as drafts)
- Email provider keys (`EMAIL_API_KEY`, `EMAIL_FROM`) so verification, reset and enquiry emails are delivered
- Commercial map tile provider for production traffic
- Licensed photography for the hero (`src/config/site.ts` → `HERO_IMAGE`) and city cards
- Campus locations: universities have one approximate main campus each; the 50 TVET colleges have none yet.
  Add verified campuses (with coordinates from each institution's website) in Admin > Locations. Private institutions are not listed yet.
- Optional: Google/Apple sign-in credentials
