import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/types";
import { OCCASIONS } from "@/lib/catalog-options";
import { SectionHeading } from "./SectionHeading";

const tones = ["bg-burgundy text-ivory", "bg-sage text-ink", "bg-gold text-ink", "bg-ink text-ivory", "bg-burgundy-soft text-ivory", "bg-ivory-deep text-ink", "bg-paper text-ink"];

export function OccasionGrid({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  return (
    <section className="cv-auto container-x py-16 md:py-24" aria-labelledby="occasion-title">
      <SectionHeading id="occasion-title" title={dict.home.occasionTitle} />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
        {OCCASIONS.map((o, i) => (
          <li key={o.key} className={i === 0 ? "col-span-2 sm:col-span-1" : ""}>
            <Link
              href={`/${locale}/sarees?occasion=${o.key}`}
              className={`group flex aspect-[4/3] flex-col justify-end border border-line p-4 transition-transform duration-300 hover:-translate-y-1 lg:aspect-[3/4] ${tones[i % tones.length]}`}
            >
              <span className="font-display text-xl leading-tight lg:text-2xl">{locale === "bn" ? o.bn : o.en}</span>
              <span className="mt-1 text-xs opacity-80 transition-opacity group-hover:opacity-100" aria-hidden>→</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
