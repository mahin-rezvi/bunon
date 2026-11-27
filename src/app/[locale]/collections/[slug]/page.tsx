import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getCollection, listProducts } from "@/server/catalog/queries";
import { parseListingParams, type RawSearchParams } from "@/server/catalog/params";
import { ProductListing } from "@/components/catalog/ProductListing";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";

type Props = { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<RawSearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const c = await getCollection(slug);
  if (!c) return {};
  const bn = locale === "bn";
  return {
    title: bn ? c.titleBn : c.titleEn,
    description: bn ? c.subtitleBn ?? undefined : c.subtitleEn ?? undefined,
    alternates: { canonical: `/${locale}/collections/${slug}` },
    openGraph: c.heroImage ? { images: [{ url: c.heroImage }] } : undefined,
  };
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const c = await getCollection(slug);
  if (!c) notFound();
  const dict = getDictionary(locale);
  const bn = locale === "bn";
  const filters = parseListingParams(await searchParams);
  const result = await listProducts(locale, filters, { collectionSlug: slug });

  return (
    <>
      <section className="texture-weave">
        <div className="container-x grid items-center gap-8 py-10 lg:grid-cols-2 lg:py-16">
          <div>
            <Breadcrumbs
              locale={locale}
              items={[{ label: dict.common.home, href: `/${locale}` }, { label: dict.nav.collections, href: `/${locale}/collections` }, { label: bn ? c.titleBn : c.titleEn }]}
            />
            <h1 className="mt-6 font-display text-display">{bn ? c.titleBn : c.titleEn}</h1>
            <p className="mt-3 font-display text-subtitle text-burgundy">{bn ? c.subtitleBn : c.subtitleEn}</p>
            <div className="woven-rule my-6 w-40" aria-hidden />
            <p className="max-w-prose text-ink-soft">{bn ? c.storyBn : c.storyEn}</p>
          </div>
          {c.heroImage ? (
            <div className="relative aspect-[16/11] overflow-hidden">
              <Image src={c.heroImage} alt="" fill sizes="(min-width: 1024px) 45vw, 100vw" fetchPriority="high" loading="eager" className="object-cover" />
            </div>
          ) : null}
        </div>
      </section>
      <div className="container-x py-10 lg:py-14">
        <ProductListing locale={locale} dict={dict} basePath={`/${locale}/collections/${slug}`} filters={filters} result={result} />
      </div>
    </>
  );
}
