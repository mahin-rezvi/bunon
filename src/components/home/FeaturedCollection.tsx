import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/types";
import type { ProductCardDTO } from "@/server/catalog/dto";
import { ProductCard } from "@/components/catalog/ProductCard";

type Featured = {
  slug: string; titleEn: string; titleBn: string; subtitleEn: string | null; subtitleBn: string | null;
  storyEn: string; storyBn: string; heroImage: string | null; cards: ProductCardDTO[];
};

/** Editorial split: large textile image + story + selected products. */
export function FeaturedCollection({ locale, dict, collection: c }: { locale: Locale; dict: Dictionary; collection: Featured | null }) {
  if (!c) return null;
  const bn = locale === "bn";
  return (
    <section className="cv-auto texture-weave py-16 md:py-24" aria-labelledby="featured-title">
      <div className="container-x grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div className="reveal relative aspect-[16/11] overflow-hidden">
          {c.heroImage ? <Image src={c.heroImage} alt="" fill sizes="(min-width: 1024px) 52vw, 100vw" quality={70} className="object-cover" /> : null}
          <div className="absolute inset-4 border border-ivory/60" aria-hidden />
        </div>
        <div>
          <p className="eyebrow mb-3">{dict.nav.collections}</p>
          <h2 id="featured-title" className="font-display text-title">{bn ? c.titleBn : c.titleEn}</h2>
          <p className="mt-2 text-subtitle font-display text-burgundy">{bn ? c.subtitleBn : c.subtitleEn}</p>
          <div className="woven-rule my-6 w-40" aria-hidden />
          <p className="max-w-prose text-ink-soft">{bn ? c.storyBn : c.storyEn}</p>
          <Link href={`/${locale}/collections/${c.slug}`} className="btn-primary mt-8">
            {dict.home.featuredCta}
          </Link>
        </div>
      </div>
      {c.cards.length ? (
        <ul className="container-x mt-14 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-6">
          {c.cards.map((p) => (
            <li key={p.id} className="reveal">
              <ProductCard product={p} locale={locale} dict={dict} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
