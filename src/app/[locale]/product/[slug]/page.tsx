import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { formatBDT } from "@/lib/money";
import { site } from "@/lib/site";
import { JsonLd } from "@/lib/jsonld";
import { FABRICS, WEAVES, optionLabel } from "@/lib/catalog-options";
import { localDigits, t, formatDate, cmToHaat } from "@/i18n/format";
import { getApprovedReviews, getProductBySlug, getShippingZones, relatedProducts } from "@/server/catalog/queries";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";
import { ProductCard } from "@/components/catalog/ProductCard";
import { VariantProvider } from "@/components/product/VariantContext";
import { ProductGallery, type GalleryImage } from "@/components/product/ProductGallery";
import { PurchasePanel } from "@/components/product/PurchasePanel";
import { ProductSpecs } from "@/components/product/ProductSpecs";
import { ReviewForm } from "@/components/product/ReviewForm";
import { FabricViewerLauncher } from "@/components/three/FabricViewerLauncher";
import { Stars } from "@/components/ui/Stars";
import { IconCash, IconReturn, IconTruck } from "@/components/ui/Icons";

export const revalidate = 300;
export async function generateStaticParams() {
  return []; // rendered on first request, then cached (ISR) and revalidated on product edits
}

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const p = await getProductBySlug(slug, locale);
  if (!p) return {};
  const image = p.images.find((i) => i.kind === "GALLERY");
  return {
    title: p.translation.seoTitle ?? `${p.translation.name} — ${optionLabel(WEAVES, p.weave, locale)}`,
    description: p.translation.seoDescription ?? p.translation.shortDescription,
    alternates: { canonical: `/${locale}/product/${slug}`, languages: { en: `/en/product/${slug}`, bn: `/bn/product/${slug}` } },
    openGraph: { type: "website", images: image ? [{ url: image.url, width: image.width, height: image.height }] : undefined },
  };
}

export default async function ProductPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const product = await getProductBySlug(slug, locale);
  if (!product) notFound();
  const dict = getDictionary(locale);
  const d = dict.product;
  const bn = locale === "bn";
  const tr = product.translation;

  const [reviews, related, zones] = await Promise.all([
    getApprovedReviews(product.id),
    relatedProducts(locale, product),
    getShippingZones(),
  ]);

  // Gallery: default variant image first, then detail/border close-ups, then other variants.
  const visible = product.images.filter((i) => i.kind !== "TEXTURE");
  const gallery: GalleryImage[] = visible.map((i) => ({ url: i.url, alt: bn ? i.altBn : i.altEn, width: i.width, height: i.height }));
  const variants = product.variants.map((v) => {
    const idx = visible.findIndex((i) => i.variantId === v.id);
    return {
      id: v.id,
      colorName: bn ? v.colorNameBn : v.colorNameEn,
      colorHex: v.colorHex,
      priceMinor: v.priceMinor,
      compareAtMinor: v.compareAtMinor,
      stock: v.stock,
      lowStockThreshold: v.lowStockThreshold,
      imageIndex: idx >= 0 ? idx : null,
    };
  });
  if (!variants.length) notFound();

  const texture = product.images.find((i) => i.kind === "TEXTURE") ?? product.images.find((i) => i.kind === "DETAIL");
  const finish = product.fabric === "muslin" ? "sheer" : product.fabric.includes("silk") ? "silk" : "matte";

  const dhaka = zones.find((z) => z.code === "DHAKA") ?? zones[0];
  const rest = zones.find((z) => z.isDefault) ?? zones[zones.length - 1];
  const minFee = zones.length ? Math.min(...zones.map((z) => z.feeMinor)) : 0;
  const etaMin = zones.length ? Math.min(...zones.map((z) => z.etaMinDays)) : 0;
  const etaMax = zones.length ? Math.max(...zones.map((z) => z.etaMaxDays)) : 0;
  const freeOver = zones.find((z) => z.freeOverMinor)?.freeOverMinor ?? null;

  const ratingAvg = product.ratingCount ? product.ratingSum / product.ratingCount : null;
  const url = `${site.url}/${locale}/product/${slug}`;
  const prices = product.variants.map((v) => v.priceMinor / 100);
  const anyInStock = product.variants.some((v) => v.stock > 0);
  const category = product.categories[0]?.category;

  const blouseAnswer = product.blousePieceIncluded
    ? product.blouseLengthCm
      ? t(d.blouseIncluded, { length: `${localDigits(product.blouseLengthCm, locale)} ${bn ? "সেমি" : "cm"} (≈ ${localDigits(cmToHaat(product.blouseLengthCm), locale)} ${bn ? "হাত" : "haat"})` })
      : d.blouseIncludedNoLength
    : d.blouseNotIncluded;

  const faqs = [
    { q: d.faqBlouseQ, a: `${blouseAnswer}. ${d.blouseStitchingNote}` },
    dhaka && rest
      ? {
          q: d.faqDeliveryQ,
          a: t(d.faqDeliveryA, {
            dhakaMin: localDigits(dhaka.etaMinDays, locale), dhakaMax: localDigits(dhaka.etaMaxDays, locale), dhakaFee: formatBDT(dhaka.feeMinor, locale),
            restMin: localDigits(rest.etaMinDays, locale), restMax: localDigits(rest.etaMaxDays, locale), restFee: formatBDT(rest.feeMinor, locale),
          }),
        }
      : null,
    { q: d.faqReturnQ, a: d.faqReturnA },
    { q: d.faqCodQ, a: d.faqCodA },
  ].filter((f): f is { q: string; a: string } => !!f);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: tr.name,
          sku: product.sku,
          description: tr.shortDescription,
          image: gallery.slice(0, 4).map((g) => `${site.url}${g.url}`),
          brand: { "@type": "Brand", name: site.brand },
          material: optionLabel(FABRICS, product.fabric, "en"),
          color: product.variants.map((v) => v.colorNameEn).join(", "),
          offers:
            prices.length > 1
              ? {
                  "@type": "AggregateOffer", priceCurrency: "BDT", lowPrice: Math.min(...prices).toFixed(2), highPrice: Math.max(...prices).toFixed(2),
                  offerCount: prices.length, availability: anyInStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url,
                }
              : {
                  "@type": "Offer", priceCurrency: "BDT", price: prices[0]!.toFixed(2), itemCondition: "https://schema.org/NewCondition",
                  availability: anyInStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url,
                },
          ...(ratingAvg ? { aggregateRating: { "@type": "AggregateRating", ratingValue: ratingAvg.toFixed(1), reviewCount: product.ratingCount } } : {}),
        }}
      />

      <div className="container-x pt-6 pb-16 lg:pt-10">
        <Breadcrumbs
          locale={locale}
          items={[
            { label: dict.common.home, href: `/${locale}` },
            { label: dict.nav.sarees, href: `/${locale}/sarees` },
            ...(category ? [{ label: bn ? category.nameBn : category.nameEn, href: `/${locale}/category/${category.slug}` }] : []),
            { label: tr.name },
          ]}
        />

        <VariantProvider variants={variants}>
          <div className="mt-6 grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
            <div className="space-y-4">
              <ProductGallery
                images={gallery}
                demoLabel={site.demoMode ? d.demoImage : undefined}
                strings={{ galleryLabel: d.galleryLabel, imageOf: d.imageOf, zoomHint: d.zoomHint, previous: dict.catalog.previous, next: dict.catalog.next }}
              />
              {site.enable3d && texture ? (
                <FabricViewerLauncher
                  textureUrl={texture.url}
                  finish={finish}
                  strings={{
                    inspect3d: d.inspect3d, inspect3dNote: d.inspect3dNote, viewer3dLabel: d.viewer3dLabel, viewer3dDisclaimer: d.viewer3dDisclaimer,
                    viewer3dUnsupported: d.viewer3dUnsupported, viewer3dHelp: d.viewer3dHelp, close3d: d.close3d,
                    rotateLeft: d.rotateLeft, rotateRight: d.rotateRight, zoomIn: d.zoomIn, zoomOut: d.zoomOut,
                  }}
                />
              ) : null}
            </div>

            <div className="space-y-8">
              <header>
                <p className="eyebrow">
                  {optionLabel(WEAVES, product.weave, locale)} · {optionLabel(FABRICS, product.fabric, locale)}
                </p>
                <h1 className="mt-3 font-display text-title text-balance">{tr.name}</h1>
                {ratingAvg ? (
                  <a href="#reviews" className="mt-2 inline-flex items-center gap-2 text-sm text-ink-soft hover:underline">
                    <Stars value={ratingAvg} label={`${ratingAvg.toFixed(1)}/5`} />
                    {t(d.reviewsCount, { count: localDigits(product.ratingCount, locale) })}
                  </a>
                ) : null}
                <p className="mt-4 text-ink-soft">{tr.shortDescription}</p>
              </header>

              <PurchasePanel
                productId={product.id}
                productName={tr.name}
                strings={{
                  color: d.color, quantity: d.quantity, addToCart: d.addToCart, adding: d.adding, added: d.added, buyNow: d.buyNow,
                  inStock: d.inStock, lowStock: d.lowStock, outOfStock: d.outOfStock, sale: d.sale, addToWishlist: d.addToWishlist,
                  removeFromWishlist: d.removeFromWishlist, decrease: dict.cart.decrease, increase: dict.cart.increase,
                  unavailable: dict.cart.unavailable, stockAdjusted: dict.cart.stockAdjusted,
                }}
              />

              <ul className="grid gap-3 border-y border-line py-5 text-sm">
                <li className="flex gap-3">
                  <IconTruck className="size-5 shrink-0 text-burgundy" />
                  <span>
                    {t(d.deliveryEstimate, { min: localDigits(etaMin, locale), max: localDigits(etaMax, locale), fee: formatBDT(minFee, locale) })}
                    {freeOver ? <span className="block text-ink-soft">{t(d.deliveryFree, { amount: formatBDT(freeOver, locale) })}</span> : null}
                  </span>
                </li>
                <li className="flex gap-3"><IconCash className="size-5 shrink-0 text-burgundy" />{dict.confidence.codBody}</li>
                <li className="flex gap-3"><IconReturn className="size-5 shrink-0 text-burgundy" />{d.returnsShort}</li>
              </ul>

              <section aria-labelledby="details-title">
                <h2 id="details-title" className="mb-4 font-display text-2xl">{d.details}</h2>
                <ProductSpecs product={product} locale={locale} dict={dict} />
              </section>

              <div className="divide-y divide-line border-y border-line">
                {[
                  { title: d.story, body: tr.description, open: true },
                  { title: d.care, body: tr.careInstructions },
                  ...(tr.washing ? [{ title: d.washing, body: tr.washing }] : []),
                  ...(tr.styling ? [{ title: d.styling, body: tr.styling }] : []),
                  { title: d.shipping, body: `${d.returnsShort} ${d.colorDisclaimer}` },
                ].map((s) => (
                  <details key={s.title} open={s.open} className="group py-1">
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-medium">
                      {s.title}
                      <span aria-hidden className="text-xl text-ink-soft transition-transform group-open:rotate-45">+</span>
                    </summary>
                    <p className="pb-4 text-ink-soft">{s.body}</p>
                  </details>
                ))}
              </div>

              <p className="text-xs text-ink-soft">{d.colorDisclaimer} {d.blouseStitchingNote}</p>
            </div>
          </div>
        </VariantProvider>

        <section id="reviews" className="mt-20 grid gap-10 border-t border-line pt-12 lg:grid-cols-[1fr_2fr]" aria-labelledby="reviews-title">
          <div>
            <h2 id="reviews-title" className="font-display text-title">{d.reviews}</h2>
            {ratingAvg ? (
              <p className="mt-3 flex items-center gap-3">
                <span className="font-display text-4xl">{localDigits(ratingAvg.toFixed(1), locale)}</span>
                <Stars value={ratingAvg} label={`${ratingAvg.toFixed(1)}/5`} size="size-5" />
              </p>
            ) : null}
            <div className="mt-6">
              <ReviewForm
                productId={product.id}
                locale={locale}
                returnTo={`/${locale}/product/${slug}#reviews`}
                strings={{
                  writeReview: d.writeReview, reviewSignIn: d.reviewSignIn, reviewOnlyBuyers: d.reviewOnlyBuyers, reviewPending: d.reviewPending,
                  rating: d.rating, reviewTitle: d.reviewTitle, reviewBody: d.reviewBody, submitReview: d.submitReview, signIn: dict.nav.signIn,
                  loading: dict.common.loading, already: d.reviewAlready, validation: dict.validation,
                }}
              />
            </div>
          </div>
          {reviews.length ? (
            <ul className="divide-y divide-line">
              {reviews.map((r) => (
                <li key={r.id} className="py-6 first:pt-0">
                  <Stars value={r.rating} label={`${r.rating}/5`} />
                  {r.title ? <p className="mt-2 font-medium">{r.title}</p> : null}
                  <p className="mt-1 text-ink-soft">{r.body}</p>
                  <p className="mt-2 text-xs text-ink-soft">
                    {r.user.name.split(" ")[0]} · {formatDate(r.createdAt, locale)}
                    {r.verifiedPurchase ? <span className="text-sage-text"> · {d.verifiedPurchase}</span> : null}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-ink-soft">{d.noReviews}</p>
          )}
        </section>

        <section className="mt-20 border-t border-line pt-12" aria-labelledby="faq-title">
          <h2 id="faq-title" className="mb-6 font-display text-title">{d.faq}</h2>
          <div className="max-w-3xl divide-y divide-line border-y border-line">
            {faqs.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {f.q}
                  <span aria-hidden className="text-xl text-ink-soft transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="pb-5 text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-4 text-sm">
            <Link href={`/${locale}/guide`} className="link-underline">{dict.nav.guide}</Link>
          </p>
        </section>

        {related.length ? (
          <section className="mt-20 border-t border-line pt-12" aria-labelledby="related-title">
            <h2 id="related-title" className="mb-8 font-display text-title">{d.related}</h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-6">
              {related.map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} locale={locale} dict={dict} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </>
  );
}
