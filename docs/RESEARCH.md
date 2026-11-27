# Bangladesh saree e-commerce: competitor research

**Method.** On 21 November 2026 I fetched the public homepages of nine Bangladeshi fashion and saree retailers. Where a homepage linked to them, I also fetched one saree listing page and one saree product page. This was a plain HTML fetch, not a logged-in session and not a full browser.

- **Two sites could not be examined.** Anjan's and Tangail Saree Kutir returned bot-verification pages.
- **Some content could not be read.** Pages that render on the client (Aarong, Rang's saree listing, Deshal's product grid) returned little usable content.
- **Coverage is nine retailers, not fifteen.** The brief asked for at least fifteen; I did not reach that, and the matrix covers only what was actually observed.

Legend: **✓** observed in the fetched page · **✗** looked for and not present in the fetched content · **?** not verifiable from this fetch · *(hypothesis)* inference, not observation.

## Competitor matrix

| | Aarong | Kay Kraft | Rang Bangladesh | Deshal | Yellow | Sinduker Saree | RoopKotha | Anjan's | TSK |
|---|---|---|---|---|---|---|---|---|---|
| Fetched | homepage | home, listing, product | homepage | home, listing | home, listing | home, listing, product | home, listing, product | **failed** (bot check) | **failed** (bot check) |
| Platform (from markup) | Next.js, client-rendered | WooCommerce | Bagisto | ? (custom, hypothesis) | Shopify | WooCommerce | WooCommerce + WoodMart | ? | ? |
| Saree reachable from homepage | ✗ (Women dept. only) | ✓ Women › Saree | one "Sharee" tile | ✓ Women › Saree + fabric sub-menu | ✓ Women › Ethnic › Sarees | ✓ rich weave menu | ✓ Bangla fabric menu | ? | ? |
| Listing filters | ? | fabric, ~50 colours, price | ? (not rendered) | sort only | none visible | price, stock | price | ? | ? |
| Sort options | ? | 8 incl. sale-first | ? | 3 | none visible | 6 | 5 | ? | ? |
| Pagination | ? | numbered pages | ? | ? | ? | "Load more" | "Load more" + per-page | ? | ? |
| Price format | ? | `৳ 4,295.00` | ? | ? | `Tk 4,795.00 + VAT` | `2,250.00৳` | `৳ 2,290` | ? | ? |
| Discount display | ? | ✗ on cards seen | promo bar 50% | ? | ✗ | strike-through + % | strike-through + % | ? | ? |
| Stock shown | ? | "3 in stock" | ? | ? | "Sold out" badges | in-stock filter only | "10 in stock" | ? | ? |
| Saree length on product page | — | ✗ | — | — | — | ✗ | ✓ 12 haat | ? | ? |
| Blouse piece info | — | ✓ text, no length | — | — | — | ✗ | ✓ 1.5 haat | ? | ? |
| Fabric / care table | — | ✓ weight, care, fabric | — | — | — | ✗ (description only) | partial | ? | ? |
| SKU | — | ✓ | — | — | — | ✗ | ✓ | ? | ? |
| Size selector on saree | — | ✗ (correct) | — | — | — | ✗ | ✗ | ? | ? |
| Payment methods named | ✗ | SSLCommerz logo | bKash, card, COD (promo); SSLCommerz, PayPal; EMI | ✗ | image (unreadable) | COD only | COD | ? | ? |
| Delivery fee on product page | ✗ | ✗ | ✗ | ✗ | free shipping, 5–8 days | ✗ (2–5 days) | ✓ Dhaka ৳70, outside ৳120 | ? | ? |
| Return policy stated | ✗ | linked | linked | linked | 15-day exchange | linked | ✓ 3-day, conditions in FAQ | ? | ? |
| Language | English | English | English + Bangla promos | English + Bangla brand text | English + Bangla banner | Bangla copy, English nav | Bangla-first | ? | ? |
| Language switcher | ✗ | ✗ | ✗ | ✗ | ✗ (locale params only) | ✗ | ✗ | ? | ? |
| Product reviews | ✗ | 0 reviews | ✗ | ✗ | ✗ | 0 reviews | 0 reviews (buyers only) | ? | ? |

Sources, all fetched on 21 November 2026:
- https://www.aarong.com/
- https://www.kaykraft.com/ and https://www.kaykraft.com/product-category/women/saree/ and https://www.kaykraft.com/product/dark-navy-blue-viscose-printed-embroidered-saree/
- https://rang-bd.com/ and https://rang-bd.com/sharee-199
- https://www.deshal.net/ and https://www.deshal.net/women/saree
- https://www.yellowclothing.net/ and https://www.yellowclothing.net/collections/saree
- https://www.sindukersaree.com/ and https://www.sindukersaree.com/product-category/saree/ and https://www.sindukersaree.com/product/premium-half-silk-saree/
- https://roopkotha.com.bd/ and its cotton category and https://roopkotha.com.bd/product/ps815/

### What individual sites do well (verified)
- **RoopKotha:** the most complete saree specification (length and blouse piece in haat, SKU, stock count), plus delivery fees and timeframes stated on the product page, a written 3-day return rule, and a FAQ in Bangla.
- **Kay Kraft:** the richest listing controls (fabric, a colour list of about 50, price, eight sort options) and a structured attributes table.
- **Yellow:** a delivery promise ("free countrywide, 5–8 business days") and a 15-day exchange shown on the homepage.
- **Deshal:** fabric sub-categories for sarees (Moslin, Silk, Jamdani, Katan, Tangail noksha) and heritage-led brand storytelling.
- **Sinduker Saree:** weave-led navigation (Jamdani, Tangail, Handloom, Semi Muslin, with sub-types) and Bangla product storytelling.

### Weaknesses observed (my assessment of fetched content)
- **Specs are inconsistent.** Most product pages lack saree length, blouse-piece length, origin or care information. Sinduker's product page has none of these as structured fields.
- **Catalogues have errors.** Kay Kraft has slug, SKU and title conflicts (a cotton title with a half-silk SKU, a saree with a salwar-kameez slug). RoopKotha's title says "Mercerized Cotton" while its description says "Cotton Saree".
- **Delivery cost is hidden until late.** Only RoopKotha shows the delivery fee before checkout.
- **No real social proof anywhere.** Every review section seen showed zero reviews.
- **No site has a language switcher**, although several mix Bangla and English copy.
- **Colour is stated as "As Picture"** (RoopKotha) without a clear mismatch-return path.
- **Some listings rely on client-side rendering**, so a plain fetch showed no products at Rang and Deshal. *(Hypothesis: this likely hurts crawlability and first-load speed on slow networks.)*

## Differentiation opportunities, and how this build addresses them

| # | Opportunity | Evidence | Implemented as |
|---|---|---|---|
| 1 | **Consistent saree spec sheet** | Only 1 of 4 product pages had length and blouse info | Structured fields for fabric, weave, length (cm + haat), width, blouse piece and its length, weight, transparency, occasions and SKU, shown from stored data on every product page |
| 2 | **Delivery cost and ETA before checkout** | Only RoopKotha shows fees | Delivery zones per district; product page shows "1–5 days · from ৳80"; checkout updates fee and ETA as soon as a district is chosen; policy page shows the live zone table |
| 3 | **True bilingual shopping** | No site has a switcher | `/en` and `/bn` routes, every UI string externalized, Bangla digits and dates, bilingual product data, locale remembered in a cookie |
| 4 | **Honest social proof** | Zero reviews everywhere | Reviews only from customers with a delivered order, moderated before publishing; honest empty state, no invented testimonials |
| 5 | **Plain-language glossary** | haat, achol and paar go unexplained | `/guide` glossary, plus haat conversion shown next to every length |
| 6 | **Colour-accuracy promise** | "As Picture" colour notes | Colour disclaimer on every product, with a 3-day return path for significant mismatch |
| 7 | **Wallets and cards named clearly, with COD** | bKash and Nagad rarely named; several sites COD-only | COD plus SSLCommerz (cards, bKash, Nagad); payment verified on the server; retry or switch to COD if a payment fails |
| 8 | **Fast, server-rendered catalogue** | Client-rendered listings seen | Server-rendered listing and product pages; about 150 KB of compressed JS; LCP 0.8–1.7 s on a throttled budget-Android profile (see ARCHITECTURE.md) |
| 9 | **Filter by weave, fabric, occasion and colour, with shareable URLs** | Filters range from none to rich | Six filter types and five sorts, all in the URL; back and forward work; typo-tolerant Bangla and English search |
| 10 | **Truthful provenance** | Heritage claims are common; verification is never shown | Origin is shown only when marked verified in the admin; no artisan biographies are invented |
| 11 | **Guest checkout with phone-based tracking** | Phone-call order confirmation (RoopKotha FAQ) | Guest checkout, `/track` by order number and phone, emailed links, PDF invoice |
| 12 | **Fabric inspection** | Single photos at most | Zoom loads a high-resolution rendition on demand; optional lazy-loaded 3D fabric preview, clearly labelled as a texture preview |

## Recommended next research
- Re-check Anjan's and Tangail Saree Kutir with a real browser; both blocked automated fetches.
- Extend to at least six more sellers: Facebook-first Jamdani sellers, Daraz saree stores, and bridal specialists. Facebook pages need manual review.
- Validate delivery fees against current courier rate cards (Pathao, Steadfast, RedX) before launch.
- Run 5–8 moderated usability sessions with Bangladeshi saree shoppers on mid-range Android phones, in both languages.
