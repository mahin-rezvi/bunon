import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { site } from "@/lib/site";
import { JsonLd } from "@/lib/jsonld";
import {
  getCategories,
  getFeaturedCollection,
  getHomeBanner,
  getLatestApprovedReviews,
  getPublishedArticles,
  productRail,
} from "@/server/catalog/queries";
import { Hero } from "@/components/home/Hero";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import { ProductRail } from "@/components/home/ProductRail";
import { FeaturedCollection } from "@/components/home/FeaturedCollection";
import { CraftStory } from "@/components/home/CraftStory";
import { OccasionGrid } from "@/components/home/OccasionGrid";
import { ConfidenceStrip } from "@/components/home/ConfidenceStrip";
import { JournalTeaser, ReviewsSection } from "@/components/home/ReviewsAndJournal";

export const revalidate = 300;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { alternates: { canonical: `/${locale}`, languages: { en: "/en", bn: "/bn", "x-default": "/en" } } };
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const [banner, categories, newArrivals, bestsellers, featured, reviews, articles] = await Promise.all([
    getHomeBanner(),
    getCategories(),
    productRail(locale, "new", 8),
    productRail(locale, "bestsellers", 4),
    getFeaturedCollection(locale),
    getLatestApprovedReviews(3),
    getPublishedArticles(3),
  ]);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: site.brand,
          url: site.url,
          logo: `${site.url}/icon.svg`,
          sameAs: site.social.map((s) => s.href),
        }}
      />
      <Hero locale={locale} dict={dict} banner={banner} />
      <ConfidenceStrip locale={locale} dict={dict} />
      <CategoryGrid locale={locale} dict={dict} categories={categories} />
      <ProductRail
        id="new-title"
        title={dict.home.newArrivalsTitle}
        products={newArrivals}
        locale={locale}
        dict={dict}
        link={{ href: `/${locale}/sarees?sort=newest`, label: dict.common.viewAll }}
      />
      <FeaturedCollection locale={locale} dict={dict} collection={featured} />
      <CraftStory locale={locale} dict={dict} />
      <ProductRail
        id="best-title"
        title={dict.home.bestsellersTitle}
        products={bestsellers}
        locale={locale}
        dict={dict}
        link={{ href: `/${locale}/sarees?sort=popular`, label: dict.common.viewAll }}
      />
      <OccasionGrid locale={locale} dict={dict} />
      <ReviewsSection locale={locale} dict={dict} reviews={reviews} />
      <JournalTeaser locale={locale} dict={dict} articles={articles} />
    </>
  );
}
