import Link from "next/link";
import { getImageProps } from "next/image";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/types";
import { HeroDepth } from "./HeroDepth";

type Banner = {
  eyebrowEn: string | null; eyebrowBn: string | null; titleEn: string; titleBn: string;
  subtitleEn: string | null; subtitleBn: string | null; ctaEn: string | null; ctaBn: string | null;
  href: string; imageUrl: string; imageAltEn: string; imageAltBn: string;
};

export function Hero({ locale, dict, banner }: { locale: Locale; dict: Dictionary; banner: Banner | null }) {
  const bn = locale === "bn";
  const eyebrow = banner ? (bn ? banner.eyebrowBn : banner.eyebrowEn) : dict.home.heroEyebrow;
  const title = banner ? (bn ? banner.titleBn : banner.titleEn) : dict.home.heroTitle;
  const body = banner ? (bn ? banner.subtitleBn : banner.subtitleEn) : dict.home.heroBody;
  const cta = banner ? (bn ? banner.ctaBn : banner.ctaEn) : dict.home.heroCta;
  const alt = banner ? (bn ? banner.imageAltBn : banner.imageAltEn) : "";
  const href = banner?.href?.startsWith("/") ? `/${locale}${banner.href}` : `/${locale}/sarees`;
  const wideSrc = banner?.imageUrl ?? "/demo/hero-wide.webp";

  // Art direction: tall crop for phones, wide for larger screens. Both optimised + prioritised.
  const common = { alt, loading: "eager", fetchPriority: "high", quality: 75, sizes: "100vw" } as const;
  const { props: { srcSet: wide } } = getImageProps({ ...common, src: wideSrc, width: 1920, height: 1080 });
  const { props: { srcSet: tall, ...rest } } = getImageProps({ ...common, src: "/demo/hero-tall.webp", width: 900, height: 1200 });

  return (
    <section className="relative overflow-hidden" aria-labelledby="hero-title">
      <HeroDepth className="relative grid min-h-[calc(100svh-9rem)] max-h-[54rem] lg:min-h-[38rem]">
        <picture className="hero-layer absolute inset-[-1.5rem] [--depth:-14]">
          <source media="(min-width: 768px)" srcSet={wide} />
          <source media="(max-width: 767px)" srcSet={tall} />
          {/* eslint-disable-next-line jsx-a11y/alt-text -- alt is supplied via getImageProps spread */}
          <img {...rest} className="size-full object-cover object-[70%_center]" />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-t from-ivory/95 via-ivory/55 to-transparent md:bg-gradient-to-r md:from-ivory/95 md:via-ivory/60 md:to-transparent" aria-hidden />

        <div className="container-x relative flex items-end pb-12 md:items-center md:pb-0">
          <div className="hero-layer max-w-xl [--depth:6]">
            {eyebrow ? <p className="eyebrow mb-5">{eyebrow}</p> : null}
            <h1 id="hero-title" className="font-display text-display text-ink text-balance">
              {title}
            </h1>
            {body ? <p className="mt-5 max-w-md text-[1.05rem] text-ink-soft">{body}</p> : null}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={href} className="btn-primary">
                {cta ?? dict.home.heroCta}
              </Link>
              <Link href="#craft" className="btn-secondary">
                {dict.home.heroSecondary}
              </Link>
            </div>
          </div>
        </div>
      </HeroDepth>
    </section>
  );
}
