import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/types";
import { Stars } from "@/components/ui/Stars";
import { formatDate } from "@/i18n/format";
import { SectionHeading } from "./SectionHeading";

type Review = {
  id: string; rating: number; title: string | null; body: string; verifiedPurchase: boolean;
  user: { name: string }; product: { slug: string; translations: Array<{ locale: string; name: string }> };
};

/** Only genuine, moderated reviews. With none yet, say so honestly instead of inventing any. */
export function ReviewsSection({ locale, dict, reviews }: { locale: Locale; dict: Dictionary; reviews: Review[] }) {
  return (
    <section className="cv-auto container-x py-16 md:py-24" aria-labelledby="reviews-title">
      <SectionHeading id="reviews-title" title={dict.home.reviewsTitle} />
      {reviews.length ? (
        <ul className="grid gap-6 md:grid-cols-3">
          {reviews.map((r) => {
            const name = r.product.translations.find((t) => t.locale === locale)?.name ?? r.product.translations[0]?.name;
            return (
              <li key={r.id} className="card-surface flex flex-col p-6">
                <Stars value={r.rating} label={`${r.rating}/5`} />
                {r.title ? <p className="mt-3 font-display text-xl">{r.title}</p> : null}
                <p className="mt-2 line-clamp-5 text-ink-soft">{r.body}</p>
                <p className="mt-auto pt-4 text-sm">
                  {r.user.name.split(" ")[0]}
                  {r.verifiedPurchase ? <span className="text-sage-text"> · {dict.product.verifiedPurchase}</span> : null}
                </p>
                <Link href={`/${locale}/product/${r.product.slug}`} className="mt-1 text-xs text-ink-soft underline underline-offset-4">{name}</Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="max-w-2xl border-l-2 border-gold pl-5 text-ink-soft">{dict.home.reviewsEmpty}</p>
      )}
    </section>
  );
}

type Article = { slug: string; titleEn: string; titleBn: string; excerptEn: string; excerptBn: string; coverImage: string | null; publishedAt: Date | null };

export function JournalTeaser({ locale, dict, articles, heading = true }: { locale: Locale; dict: Dictionary; articles: Article[]; heading?: boolean }) {
  if (!articles.length) return null;
  const bn = locale === "bn";
  return (
    <section className="cv-auto container-x py-16 md:py-24" aria-labelledby={heading ? "journal-title" : undefined} aria-label={heading ? undefined : dict.journal.title}>
      {heading ? <SectionHeading id="journal-title" title={dict.home.journalTitle} link={{ href: `/${locale}/journal`, label: dict.common.viewAll }} /> : null}
      <ul className="grid gap-8 md:grid-cols-3">
        {articles.map((a) => (
          <li key={a.slug} className="reveal">
            <Link href={`/${locale}/journal/${a.slug}`} className="group block">
              <div className="card-media relative aspect-[16/10] overflow-hidden bg-ivory-deep">
                {a.coverImage ? <Image src={a.coverImage} alt="" fill sizes="(min-width: 768px) 30vw, 100vw" quality={60} className="object-cover" /> : null}
              </div>
              {a.publishedAt ? <p className="mt-4 text-xs text-ink-soft">{formatDate(a.publishedAt, locale)}</p> : null}
              <h3 className="mt-1 font-display text-2xl group-hover:text-burgundy">{bn ? a.titleBn : a.titleEn}</h3>
              <p className="mt-2 line-clamp-2 text-sm text-ink-soft">{bn ? a.excerptBn : a.excerptEn}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
