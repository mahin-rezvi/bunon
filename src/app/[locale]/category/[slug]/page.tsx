import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getCategory, listProducts } from "@/server/catalog/queries";
import { activeFilterCount, parseListingParams, type RawSearchParams } from "@/server/catalog/params";
import { ProductListing } from "@/components/catalog/ProductListing";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";

type Props = { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<RawSearchParams> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const category = await getCategory(slug);
  if (!category) return {};
  const f = parseListingParams(await searchParams);
  const name = locale === "bn" ? category.nameBn : category.nameEn;
  const dict = getDictionary(locale);
  return {
    title: `${name} ${dict.nav.sarees}`,
    description: (locale === "bn" ? category.descriptionBn : category.descriptionEn) ?? dict.meta.description,
    alternates: { canonical: `/${locale}/category/${slug}`, languages: { en: `/en/category/${slug}`, bn: `/bn/category/${slug}` } },
    robots: activeFilterCount(f) || f.page > 1 || f.q ? { index: false, follow: true } : undefined,
    openGraph: category.imageUrl ? { images: [{ url: category.imageUrl }] } : undefined,
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const category = await getCategory(slug);
  if (!category) notFound();
  const dict = getDictionary(locale);
  const filters = parseListingParams(await searchParams);
  const result = await listProducts(locale, filters, { categorySlug: slug });
  const name = locale === "bn" ? category.nameBn : category.nameEn;
  const description = locale === "bn" ? category.descriptionBn : category.descriptionEn;

  return (
    <div className="container-x py-8 lg:py-12">
      <Breadcrumbs
        locale={locale}
        items={[{ label: dict.common.home, href: `/${locale}` }, { label: dict.nav.sarees, href: `/${locale}/sarees` }, { label: name }]}
      />
      <header className="mt-4 mb-6 max-w-3xl lg:mb-10">
        <h1 className="font-display text-title">{name}</h1>
        {description ? <p className="mt-2 text-ink-soft">{description}</p> : null}
      </header>
      <ProductListing
        locale={locale}
        dict={dict}
        basePath={`/${locale}/category/${slug}`}
        filters={filters}
        result={result}
        hideWeave={["jamdani", "tangail", "katan"].includes(slug)}
        hideFabric={["silk", "muslin", "cotton"].includes(slug)}
      />
    </div>
  );
}
