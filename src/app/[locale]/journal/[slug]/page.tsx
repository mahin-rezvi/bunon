import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getArticle } from "@/server/catalog/queries";
import { RichText } from "@/components/ui/RichText";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";
import { JsonLd } from "@/lib/jsonld";
import { site } from "@/lib/site";
import { formatDate, localDigits, t } from "@/i18n/format";

export const revalidate = 600;
export async function generateStaticParams() {
  return [];
}
type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const a = await getArticle(slug);
  if (!a || !isLocale(locale)) return {};
  const bn = locale === "bn";
  return {
    title: a.seoTitle ?? (bn ? a.titleBn : a.titleEn),
    description: a.seoDesc ?? (bn ? a.excerptBn : a.excerptEn),
    alternates: { canonical: `/${locale}/journal/${slug}`, languages: { en: `/en/journal/${slug}`, bn: `/bn/journal/${slug}` } },
    openGraph: { type: "article", images: a.coverImage ? [{ url: a.coverImage }] : undefined },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const a = await getArticle(slug);
  if (!a) notFound();
  const dict = getDictionary(locale);
  const bn = locale === "bn";
  const body = bn ? a.bodyBn : a.bodyEn;
  const minutes = Math.max(1, Math.round(body.split(/\s+/).length / 200));

  return (
    <article className="pb-10">
      <JsonLd
        data={{
          "@context": "https://schema.org", "@type": "Article", headline: bn ? a.titleBn : a.titleEn,
          datePublished: a.publishedAt?.toISOString(), dateModified: a.updatedAt.toISOString(),
          image: a.coverImage ? `${site.url}${a.coverImage}` : undefined, publisher: { "@type": "Organization", name: site.brand },
        }}
      />
      <div className="container-x max-w-3xl pt-10">
        <Breadcrumbs locale={locale} items={[{ label: dict.common.home, href: `/${locale}` }, { label: dict.journal.title, href: `/${locale}/journal` }, { label: bn ? a.titleBn : a.titleEn }]} />
        <h1 className="mt-6 font-display text-display text-balance">{bn ? a.titleBn : a.titleEn}</h1>
        <p className="mt-4 text-sm text-ink-soft">
          {a.publishedAt ? formatDate(a.publishedAt, locale, { dateStyle: "long" }) : null} · {t(dict.journal.minutes, { n: localDigits(minutes, locale) })}
        </p>
      </div>
      {a.coverImage ? (
        <div className="container-x mt-10 max-w-5xl">
          <div className="relative aspect-[16/9] overflow-hidden">
            <Image src={a.coverImage} alt={(bn ? a.coverAltBn : a.coverAltEn) ?? ""} fill sizes="(min-width: 1024px) 64rem, 100vw" fetchPriority="high" loading="eager" className="object-cover" />
          </div>
        </div>
      ) : null}
      <div className="container-x mt-10 max-w-2xl text-lg">
        <p className="mb-8 font-display text-2xl text-ink">{bn ? a.excerptBn : a.excerptEn}</p>
        <RichText text={body} />
      </div>
    </article>
  );
}
