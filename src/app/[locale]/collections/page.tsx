import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getCategories, getCollections } from "@/server/catalog/queries";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";

export const revalidate = 300;
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getDictionary(locale).nav.collections, alternates: { canonical: `/${locale}/collections` } };
}

export default async function CollectionsPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const bn = locale === "bn";
  const [collections, categories] = await Promise.all([getCollections(), getCategories()]);

  return (
    <div className="container-x py-8 lg:py-12">
      <Breadcrumbs locale={locale} items={[{ label: dict.common.home, href: `/${locale}` }, { label: dict.nav.collections }]} />
      <h1 className="mt-4 font-display text-title">{dict.nav.collections}</h1>

      <ul className="mt-10 grid gap-8 md:grid-cols-2">
        {collections.map((c, i) => (
          <li key={c.slug}>
            <Link href={`/${locale}/collections/${c.slug}`} className="group block">
              <div className="card-media relative aspect-[16/10] overflow-hidden bg-ivory-deep">
                {c.heroImage ? <Image src={c.heroImage} alt="" fill sizes="(min-width: 768px) 45vw, 100vw" loading={i < 2 ? "eager" : "lazy"} className="object-cover" /> : null}
              </div>
              <h2 className="mt-4 font-display text-3xl group-hover:text-burgundy">{bn ? c.titleBn : c.titleEn}</h2>
              <p className="mt-1 text-ink-soft">{bn ? c.subtitleBn : c.subtitleEn}</p>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mt-20 mb-6 font-display text-2xl">{dict.home.collectionsTitle}</h2>
      <ul className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <li key={c.slug}>
            <Link href={`/${locale}/category/${c.slug}`} className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 hover:border-burgundy hover:text-burgundy">
              {bn ? c.nameBn : c.nameEn}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
