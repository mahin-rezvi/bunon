# Bunon: a Bangladeshi saree boutique (Next.js 16)

**Live deployment:** [Cloudflare Worker](https://saree.bunon.workers.dev)

A bilingual (English/বাংলা) saree e-commerce platform built for Bangladesh. It has a fast, server-rendered storefront and a real commerce backend: inventory that can't oversell, server-verified payments, cash on delivery, delivery zones, emails, PDF invoices, and an admin dashboard. There is also an optional, lazy-loaded 3D fabric preview.

Admin users can preview product metadata from supported Bangladesh supplier pages (Shodagor, SB Collections and Sajo Bangalira Sajo), then create a draft with its source URL. Orders snapshot that URL; the shop owner receives an invoice email with clickable supplier links and a PDF invoice attachment when a COD order is placed or an online payment is confirmed. Imported products still need verified details, retail pricing, stock, Bangla copy and authorized shop photography before publishing.

> **Demonstration content.** "Bunon" is a placeholder brand (`NEXT_PUBLIC_BRAND_NAME`). Products, prices, stock, coupons, delivery fees, contact details and all imagery are sample data. The imagery is original, procedurally generated textile artwork, not product photography and not taken from any other store. A visible banner says so while `NEXT_PUBLIC_DEMO_MODE=true`.

- Research and competitor matrix: [docs/RESEARCH.md](docs/RESEARCH.md)
- Architecture, design system, data model, security and performance: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## Quick start (local)
Requirements: Node 24+ and PostgreSQL 15+. Docker is the easiest way to get Postgres.

```bash
# 1. Database (any Postgres works; this one runs on port 5434)
docker run -d --name bunon-postgres -e POSTGRES_USER=bunon -e POSTGRES_PASSWORD=bunon_dev_password \
  -e POSTGRES_DB=bunon -p 5434:5432 -v bunon_pgdata:/var/lib/postgresql/data postgres:17-alpine

# 2. Install and configure
npm install
cp .env.example .env    # then fill in DATABASE_URL, SESSION_SECRET, TEST_GATEWAY_SECRET, ADMIN_*

# 3. Schema, demo artwork and demo data
npx prisma migrate deploy
npm run images:demo     # writes original demo artwork to public/demo (~6 MB, ~45 s)
npm run db:seed         # 18 sarees, 10 categories, 2 collections, coupons, delivery zones, journal, admin user

# 4. Run
npm run dev             # http://localhost:3100  → redirects to /en or /bn
```
The admin is at `/admin`; sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD`. To wipe test orders and start fresh, run `npm run db:reset`, which reapplies the migrations and re-seeds.

## Scripts
| Script | What it does |
|---|---|
| `dev` / `build` / `start` | Next.js on port 3100 |
| `typecheck` · `lint` | `tsc --noEmit` · ESLint (Next core-web-vitals + TS) |
| `test` | Vitest unit tests plus DB integration tests (oversell race, idempotent restock) |
| `test:e2e` | Playwright on a Pixel 7 profile: COD checkout, online payment, filters, sticky buy bar, admin authorization and state machine, axe WCAG 2.2 AA on 9 pages |
| `perf:budget` | Measures JS bytes, LCP and CLS on a throttled budget-Android profile against a running production server; exits 1 if over budget |
| `db:migrate` · `db:deploy` · `db:seed` · `db:reset` | Prisma migrations and seed |
| `images:demo` | Regenerates the demo artwork |

## What was verified (21 Nov 2026, this machine)
- `tsc --noEmit`: clean.
- `eslint .`: clean.
- `npm audit`: 0 vulnerabilities.
- `vitest run`: 49 tests pass, including the real-Postgres concurrency test (8 simultaneous buyers, 1 unit, exactly 1 sale).
- `next build`: succeeds.
- `playwright test` against the production build: 15 tests pass (6 journeys plus 9 accessibility scans).
- `perf:budget`: all pages within budget. JS 149–156 KB compressed, LCP 0.8–1.7 s, CLS ≤ 0.05 (details in ARCHITECTURE.md §9).

**Not verified:**
- SSLCommerz against the real sandbox (no credentials were available).
- Resend delivery (no API key; emails were recorded as `SKIPPED`).
- Cloudinary uploads.
- Behaviour on physical devices.
- Real-user Core Web Vitals.

## Environment & external credentials
See `.env.example`; every variable is documented there. In summary:

| Integration | Needed for | Without it |
|---|---|---|
| `DATABASE_URL` | everything | — |
| `SESSION_SECRET` (≥ 32 chars) | session, cart and order-link token hashing | app refuses to start sessions |
| `PAYMENTS_MODE=test` + `TEST_GATEWAY_SECRET` | the clearly labelled internal test gateway (no money moves) | test gateway hidden |
| `SSLCOMMERZ_STORE_ID` / `_PASSWORD` (+ `SSLCOMMERZ_SANDBOX`) | cards, bKash, Nagad via SSLCommerz. Register at developer.sslcommerz.com for sandbox credentials, or apply for a merchant account | SSLCommerz option hidden; COD still works |
| `RESEND_API_KEY` + verified `EMAIL_FROM` domain | transactional emails | emails recorded in `EmailDelivery` as `SKIPPED` |
| `ADMIN_EMAIL` | order invoice email recipient | admin invoice delivery is skipped |
| `STORAGE_DRIVER=cloudinary` + `CLOUDINARY_*` | admin image uploads on serverless or multi-server hosting | `local` driver writes to `public/uploads` (single server only) |
| `CRON_SECRET` | `/api/cron/release-reservations` | expired payment holds are only released when the admin dashboard is opened |

**Payments go-live checklist:**
1. Get SSLCommerz merchant credentials.
2. Set `PAYMENTS_MODE=live` and `SSLCOMMERZ_SANDBOX=false`.
3. Set `NEXT_PUBLIC_SITE_URL` to the public HTTPS URL. The IPN and return URLs are derived from it.
4. Place a real low-value order and refund it.
5. Confirm the IPN reaches `/api/payments/sslcommerz/ipn`.

Direct bKash and Nagad merchant APIs are **not** integrated; both wallets are offered on the SSLCommerz page. A direct adapter only needs to implement `PaymentProvider` in `src/server/payments/`.

## Deployment
**Recommended: Vercel plus managed Postgres (Neon or Supabase).**
1. Create the database and set `DATABASE_URL`. Use the pooled connection string for the app.
2. Set all variables from `.env.example` in the Vercel project.
   - Use `STORAGE_DRIVER=cloudinary`, because Vercel's filesystem is read-only.
   - Set `NEXT_PUBLIC_DEMO_MODE=false` when going live. This also turns on indexing in `robots.txt`.
3. Build command: `prisma migrate deploy && next build`.
4. `vercel.json` schedules the reservation-release cron every 10 minutes. Vercel sends `Authorization: Bearer $CRON_SECRET` automatically.
5. Seed once from your machine (`npm run db:seed` with the production `DATABASE_URL`), or create products in the admin. Upload real product photography and **delete the demo catalogue**.

**VPS or Docker alternative:** `npm ci && npx prisma migrate deploy && npm run build && npm start` behind Nginx or Caddy with TLS. Make sure the proxy sets `X-Forwarded-For`, which the rate limiter relies on. Call the cron endpoint from system cron.

**Cloudflare Workers:** this repo uses OpenNext with Hyperdrive for Postgres, KV for ISR/media, D1 for tag invalidation, and a Worker cron for reservation cleanup. Keep production credentials outside the repo in `~/.config/bunon/production.env` (or set `BUNON_ENV_FILE`); it must contain `DATABASE_URL`, `DIRECT_DATABASE_URL`, `SESSION_SECRET`, `CRON_SECRET`, and `NEXT_PUBLIC_SITE_URL` (or `BUNON_SITE_URL`). Include `ADMIN_EMAIL`, `RESEND_API_KEY`, and `EMAIL_FROM` to deliver owner invoices. Release with:

```bash
npm run cf:migrate
npm run cf:build
npm run cf:deploy
```

`cf:deploy` installs the configured runtime secrets from that external env file. `ADMIN_EMAIL` is included so the Cloudflare Worker can send the supplier-linked invoice emails. The public worker or custom domain is embedded in payment callbacks and order links.

**CI:** `.github/workflows/ci.yml` runs migrations, typecheck, lint, unit and integration tests, build, end-to-end and accessibility tests, and the performance budget, all against a Postgres service.

## Known limitations & remaining work
- **Content is demo.** Replace the demo artwork with real fabric photography: drape, close-up of the weave, border, pallu and colour-true flat lay. Origins are all unverified, so none are shown.
- **Geography:** division and district are validated selects for all 64 districts. Upazila/thana is free text; a full upazila dataset can be added to `src/lib/bd-geo.ts`.
- **Couriers:** shipments record carrier, tracking number and URL manually. There is no Pathao, Steadfast or RedX API integration yet; this needs commercial API access.
- **Invoice PDFs are English-only.** pdf-lib can't shape Bangla script. Bangla order details appear in the web order page and in emails. Use a renderer with HarfBuzz shaping (for example headless Chromium) if Bangla invoices are required.
- **Invoice numbers can have gaps** if two first downloads race. Reserve numbers at confirmation if your accountant requires gapless numbering.
- **Auth:** email and password only. No email verification, password reset or 2FA yet. Password reset should be added before launch; it needs Resend configured.
- **Admin:** editorial collections and category images are seeded but not yet editable in the admin; the hero banner, journal, products, coupons, zones, orders and reviews are. Staff management is done in the database (set `role` to `STAFF` or `ADMIN`).
- **Search** uses Postgres trigram indexes. This is good for thousands of products; consider Meilisearch or Typesense beyond that.
- **Rate limiting and analytics** use Postgres tables. Swap to Redis or Upstash if traffic grows.
- **Server Action body limit** is raised to 9 MB globally to allow image uploads. Move uploads to a signed direct-to-Cloudinary flow to restore the 1 MB default.
- **3D:** the viewer shows the fabric texture on a virtual panel, labelled as such. Real garment models (`Product.modelUrl`, GLB with Draco or Meshopt and KTX2) are not implemented because no such assets exist.
- **Research:** 7 of 9 competitor sites were readable by automated fetch. The brief asked for at least 15 competitors; see RESEARCH.md for what's left.
- **Next.js generated `AGENTS.md`** on first dev run. It's harmless; disable it with `agentRules: false` in `next.config.ts` if unwanted.
