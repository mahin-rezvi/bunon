import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/types";
import { SectionHeading } from "./SectionHeading";

type Category = { slug: string; nameEn: string; nameBn: string; descriptionEn: string | null; descriptionBn: string | null; imageUrl: string | null; showOnHome: boolean };

export function CategoryGrid({ locale, dict, categories }: { locale: Locale; dict: Dictionary; categories: Category[] }) {
  const items = categories.filter((c) => c.showOnHome);
  if (!items.length) return null;
  return (
    <section className="container-x py-16 md:py-24" aria-labelledby="collections-title">
      <SectionHeading id="collections-title" title={dict.home.collectionsTitle} body={dict.home.collectionsBody} />
      {/* Horizontal, snap-scrolling row on phones; grid on larger screens. */}
      <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-5 md:gap-5 md:overflow-visible md:px-0">
        {items.map((c, i) => (
          <li key={c.slug} className="w-[42%] shrink-0 snap-start sm:w-[30%] md:w-auto">
            <Link href={`/${locale}/category/${c.slug}`} className="group block">
              <div className="card-media relative aspect-[4/5] overflow-hidden bg-ivory-deep">
                {c.imageUrl ? (
                  <Image src={c.imageUrl} alt="" fill sizes="(min-width: 768px) 18vw, 42vw" quality={60} loading={i < 3 ? "eager" : "lazy"} className="object-cover" />
                ) : null}
              </div>
              <p className="mt-3 font-display text-xl group-hover:text-burgundy">{locale === "bn" ? c.nameBn : c.nameEn}</p>
              <p className="line-clamp-2 text-xs text-ink-soft">{locale === "bn" ? c.descriptionBn : c.descriptionEn}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
