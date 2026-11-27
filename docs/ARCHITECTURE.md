# Architecture & design

## 1. Product strategy
**Positioning:** a modern Bangladeshi luxury saree boutique that wins on **trust and clarity**, not decoration. Every saree shows exactly what you're buying (fabric, weave, measurements, blouse piece, care), what it costs to deliver and how long it takes, and what happens if the colour isn't right. All of this is in Bangla and English, on pages light enough for a budget Android phone.

**Priority order:**
1. Usability and conversion
2. Performance
3. Visual quality
4. Accessibility and trust
5. Reliability
6. Progressive 3D

The research behind this strategy is in [RESEARCH.md](RESEARCH.md).

## 2. Information architecture
```
/[en|bn]
├── /                         Home: hero → trust strip → shop by weave & fabric → new arrivals → featured
│                             collection → craft story → bestsellers → occasions → reviews → journal
├── /sarees                   All sarees (search + filters + sort + pagination, all in the URL)
├── /category/[slug]          Jamdani, Tangail, Silk, Muslin, Cotton, Katan, Bridal, Handloom, Festive, Everyday
├── /collections[/slug]       Editorial collections (Winter Weave, Boishakh Edit)
├── /product/[slug]           Product detail page
├── /cart · /checkout · /checkout/test-gateway/[tx]
├── /order/[number]?t=…       Guest order page (secret link), retry payment / switch to COD, requests, invoice
├── /track                    Track by order number + phone
├── /login · /register · /account (orders, addresses, wishlist, preferences)
├── /journal[/slug] · /our-story · /guide (glossary) · /policies/[delivery|returns|payments|privacy|terms]
/admin                        Dashboard · orders · returns & cancellations · products · reviews · coupons
                              customers · content (hero, journal) · delivery zones
/api                          me · payments (SSLCommerz IPN/return, test webhook) · invoice · cron
```
Shopping by occasion uses query filters (`/sarees?occasion=eid`) rather than thin standalone pages. Filtered and paginated listings are `noindex, follow`, with canonical URLs on the base listing.

## 3. Design system ("Modern Bengali luxury")
- **Palette** (tokens in `src/app/globals.css` `@theme`): Ivory `#F5F0E8`, Burgundy `#541C30`, Gold `#C49B65`, Ink `#28221F`, Sage `#8B9B7A`.
  - Gold and sage fail AA contrast as text on ivory, so text uses `gold-text #7A5A2E` and `sage-text #4F5D44`.
- **Type:**
  - Cormorant Garamond (display; weights 500 and 600 only).
  - Inter (UI).
  - Noto Sans Bengali, not preloaded: it loads through `unicode-range` only when Bangla text renders.
  - Fluid sizes with `clamp()`. Bangla pages get +6% size, more line-height and no letter-spacing.
- **Motifs:**
  - The `woven-rule` separator, a hairline with a Jamdani diamond.
  - Pure-CSS `texture-weave` panels, which need no image requests.
- **Motion** (no motion library):
  - Scroll reveals use CSS scroll-driven animations, compositor-only.
  - The hero depth effect is about 1 KB: pointer position drives CSS variables, on fine pointers only, paused off-screen.
  - Everything is off under `prefers-reduced-motion`.
  - The hero headline is never animated, so it can't delay LCP.
- **Components:**
  - Native `<dialog>` drawers give focus trapping, Escape and an inert background for free.
  - Tap targets are at least 44 px.
  - Product cards are server components with two tiny client islands (wishlist and quick-add).

## 4. Technology decisions
| Choice | Why |
|---|---|
| Next.js 16 App Router, React 19, TS strict | Server Components by default; ISR for the catalogue; Server Actions for mutations |
| Tailwind CSS v4 | CSS-first tokens; no runtime cost |
| PostgreSQL + Prisma 7.10 (stable; the npm `latest` tag was an 8.0 RC) | Typed queries, migrations, driver adapter `@prisma/adapter-pg` |
| Custom auth (scrypt + DB sessions) instead of Auth.js | Email/password is all that's needed. No third-party OAuth, no beta dependency, and full control over cookie and session security. Revocable sessions. |
| Zod 4 | One schema shared by forms and Server Actions |
| pdf-lib | Pure-JS, server-compatible invoices |
| Resend via HTTP API | No SDK needed; every send recorded |
| three.js (no React Three Fiber) | One small lazy chunk (137 KB compressed) for a single viewer; R3F would add weight for no benefit here |
| sharp | Upload re-encoding and demo artwork |
| No global state library, no icon library, no carousel library | Kept out of the bundle |

**Rendering strategy:**
- Home, product pages, collections, journal and policies are statically generated with **5-minute ISR**. Admin edits call `revalidatePath`, so changes appear immediately.
- Per-visitor state (cart, wishlist, user) comes from one `/api/me` request after paint. This keeps catalogue pages static and cacheable at the CDN.
- Listings with filters, checkout, account and admin are rendered dynamically.

## 5. Code structure
```
src/app/            routes (storefront under [locale], admin, api)
src/components/     ui · layout · home · catalog · product · cart · checkout · account · three · admin · providers
src/features/       Server Actions (the "use server" boundary): cart, checkout, orders, auth, account, reviews, wishlist, admin/*
src/server/         domain services (server-only): catalog, cart, pricing, shipping, orders, inventory, payments, email, invoice, storage, auth, admin
src/lib/            shared utilities: money, phone, validation, bd-geo, catalog-options, env, db, crypto
src/i18n/           locales, dictionaries (en/bn, type-checked to the same shape), formatting
prisma/             schema, migrations (with hand-written CHECK constraints), seed, demo catalogue
scripts/            demo artwork generator, performance budget
tests/              unit, integration (real DB), e2e (Playwright + axe)
```
Pure domain logic (`pricing/totals`, `orders/state-machine`, `shipping/zones`, `catalog/params`, `lib/money`, `lib/phone`) has no I/O and is unit-tested.

## 6. Data model (highlights)
Entities: User, Session, Address, Category, Collection, Product, ProductTranslation, ProductVariant, ProductImage, InventoryMovement, Cart, CartItem, WishlistItem, ShippingZone, Coupon, Order, OrderItem, OrderEvent, Payment, PaymentEvent, Shipment, OrderRequest, Invoice, Review, Banner, Article, EmailDelivery, AuditLog, StoreSetting, AnalyticsEvent, RateLimitBucket, Counter.

**Integrity guarantees enforced by the database**, not just the code (`prisma/migrations/*_init`):
- `stock >= 0`; `priceMinor > 0`; `compareAt > price`
- `lineTotal = unitPrice × quantity`; `total = subtotal − discount + shipping`
- Rating between 1 and 5; coupon `usedCount <= usageLimit`; one default address per user
- Unique keys: order number, idempotency key, payment `transactionId`, payment `eventKey`, SKU, slug, `(productId, userId)` review
- Money is stored as integer poisha everywhere. There are no floats in any authoritative calculation.
- Order items snapshot name, SKU, colour, price and image, so orders never change when the catalogue does.
- `pg_trgm` GIN indexes give typo-tolerant, Bangla-aware search.

## 7. Critical flows
**Placing an order** (`server/orders/place-order.ts`), all in one transaction:
1. Idempotency check.
2. Re-read prices from the database; the client sends no prices.
3. Resolve the delivery zone from the district.
4. Evaluate the coupon, check the per-customer limit, and claim a use atomically (`UPDATE … WHERE usedCount < usageLimit`).
5. Take the next number from an atomic yearly counter.
6. Create the order with snapshots.
7. Reserve stock: `UPDATE … SET stock = stock − q WHERE stock >= q`, row-locked and processed in id order to avoid deadlocks.
8. Create the payment record and clear the purchased cart lines.

The integration test fires 8 concurrent buyers at 1 unit: exactly 1 wins.

**Online payment:**
- The order is `PENDING_PAYMENT` with a 30-minute stock reservation.
- The shopper is redirected to the provider.
- An order is marked paid **only** after server-side verification:
  - **SSLCommerz:** every IPN or return is re-validated through the Order Validation API, and the amount and transaction id are checked.
  - **Test gateway:** an HMAC-signed callback.
- Each provider event is recorded once (`PaymentEvent.eventKey` unique, `INSERT … ON CONFLICT DO NOTHING`).
- If a payment arrives after the reservation expired, the code tries to re-reserve stock. If the stock is gone, the order is flagged **REFUND REQUIRED** for staff.
- The shopper can retry payment or switch to COD while the reservation holds.
- A cron job (`/api/cron/release-reservations`) cancels expired holds and returns their stock.

**Order lifecycle:**
- A single state machine governs status changes:
  - `PENDING_PAYMENT → CONFIRMED → PROCESSING → SHIPPED → DELIVERED → RETURNED → REFUNDED`
  - Cancellation is possible until the order ships.
- Each transition is an optimistic `UPDATE … WHERE status = from`.
- Cancelled and returned orders restock exactly once (an idempotent `stockReleased` flag).
- COD orders become paid on delivery.
- Refunds require money to have been collected, and only admins can mark them.
- Emails go out on placed, paid, shipped, delivered and cancelled.

## 8. Security
- **Server-side authority:**
  - Never trusts client prices, discounts, payment status or roles.
  - Zod re-validation in every Server Action.
  - `requireStaff()` inside **every** admin action and page, not only the layout.
- **Sessions and tokens:**
  - Session, cart and guest-order tokens are random 256-bit values, stored only as HMAC-SHA256 hashes peppered with `SESSION_SECRET`.
  - Cookies are `__Host-` prefixed, `httpOnly`, `Secure` and `SameSite=Lax` in production.
- **Passwords:** scrypt (N=2^15). Unknown emails cost the same time as real ones, so response timing doesn't reveal which accounts exist.
- **Rate limiting:** a Postgres-backed limiter covers login, registration, checkout, tracking, cart, reviews and order requests.
- **CSRF:** Server Actions rely on Next's built-in Origin check. Payment callbacks are verified server-to-server.
- **Uploads:** magic-byte sniffing, 8 MB limit, re-encoding through sharp (strips EXIF and GPS), pixel limits.
- **Headers:** CSP `frame-ancestors 'none'`, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, and HSTS in production.
- **Account linking:** registering with an email does **not** claim earlier guest orders, since email isn't verified.
- **Dependencies:** `npm audit` reports 0 vulnerabilities. A transitive ReDoS in `effect` (Prisma CLI) is pinned to the patched 3.22.5.

## 9. Performance (measured)
These figures come from `npm run perf:budget` against a production build. The profile is 1.6 Mbps with 150 ms RTT and a 4× CPU slowdown, with Chromium emulating a budget Android phone.

| Page | JS transferred (compressed) | LCP | CLS |
|---|---|---|---|
| Home (en) | 149 KB | 1.09 s | 0.000 |
| Home (bn) | 149 KB | 0.97 s | 0.048 |
| Listing | 153 KB | 0.80 s | 0.002 |
| Product page | 156 KB | 1.69 s | 0.002 |
| Checkout | 153 KB | 0.79 s | 0.001 |

- The 3D viewer chunk (137 KB compressed) loads only after "Inspect fabric in 3D" is tapped.
- The script fails if three.js appears on a product page at load.
- Budgets: JS ≤ 190 KB, LCP ≤ 2.5 s, CLS ≤ 0.1. CI fails on regression.
- These are lab numbers on localhost. Real-user Core Web Vitals must be measured in the field (for example with Vercel Speed Insights or CrUX) after launch.

Techniques used:
- An art-directed `<picture>` hero with `fetchPriority="high"`.
- AVIF and WebP with an explicit `qualities` list.
- Fixed aspect ratios to prevent layout shift.
- `content-visibility:auto` below the fold.
- High-resolution zoom images requested only on zoom.
- No global state, icon or animation libraries.
- Fonts subset and preloaded only where needed.

## 10. Accessibility
- axe-core finds zero WCAG 2.2 A/AA violations on 9 key pages, in English and Bangla (`tests/e2e/a11y.spec.ts`).
- Skip link, visible focus, labelled controls, `aria-live` for cart and price changes, and keyboard-operable gallery and menus.
- Native dialogs; reduced-motion support.
- The 3D viewer has button controls as well as drag, and is described as an image.

## 11. 3D: honest progressive enhancement
- The fabric texture is mapped onto a gently pleated virtual panel, using a physically based material with sheen for silk and transparency for muslin.
- It renders on demand (no animation loop), caps DPR at 1.0 or 1.75 by device class, and disposes all GPU resources on close.
- It's behind `NEXT_PUBLIC_ENABLE_3D` and has a WebGL support check with a fallback message.
- **It is labelled as a texture preview, not a garment simulation.** `Product.modelUrl` is reserved for real GLB models when photogrammetry or 3D assets exist.
