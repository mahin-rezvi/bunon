import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { listProducts } from "@/server/catalog/queries";
import { activeFilterCount, parseListingParams, type RawSearchParams } from "@/server/catalog/params";
import { ProductListing } from "@/components/catalog/ProductListing";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<RawSearchParams> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  const f = parseListingParams(await searchParams);
  // Filtered/paginated/search permutations are not indexed (avoids thin duplicate pages).
  const isBase = !f.q && activeFilterCount(f) === 0 && f.page === 1;
  return {
    title: f.q ? dict.catalog.searchResultsFor.replace("{q}", f.q) : dict.catalog.title,
    description: dict.meta.description,
    alternates: { canonical: `/${locale}/sarees`, languages: { en: "/en/sarees", bn: "/bn/sarees" } },
    robots: isBase ? undefined : { index: false, follow: true },
  };
}

export default async function SareesPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const filters = parseListingParams(await searchParams);
  const result = await listProducts(locale, filters);

  return (
    <div className="container-x py-8 lg:py-12">
      <Breadcrumbs locale={locale} items={[{ label: dict.common.home, href: `/${locale}` }, { label: dict.catalog.title }]} />
      <h1 className="mt-4 mb-6 font-display text-title lg:mb-10">{dict.catalog.title}</h1>
      <ProductListing locale={locale} dict={dict} basePath={`/${locale}/sarees`} filters={filters} result={result} />
    </div>
  );
}
