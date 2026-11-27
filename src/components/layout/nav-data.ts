import type { Dictionary } from "@/i18n/dictionaries/types";
import type { Locale } from "@/i18n/config";
import { FABRICS, OCCASIONS } from "@/lib/catalog-options";

export type NavGroup = { title: string; links: Array<{ label: string; href: string }> };

/** Navigation model shared by desktop mega-menu, mobile drawer and footer. */
export function buildNav(locale: Locale, dict: Dictionary, categories: Array<{ slug: string; nameEn: string; nameBn: string }>) {
  const L = (p: string) => `/${locale}${p}`;
  const name = (o: { en: string; bn: string }) => (locale === "bn" ? o.bn : o.en);
  const weaves = categories.filter((c) => ["jamdani", "tangail", "katan", "muslin", "handloom"].includes(c.slug));
  return {
    sareeGroups: [
      {
        title: dict.nav.byFabric,
        links: FABRICS.map((f) => ({ label: name(f), href: L(`/sarees?fabric=${f.key}`) })),
      },
      {
        title: dict.nav.collections,
        links: weaves.map((c) => ({ label: locale === "bn" ? c.nameBn : c.nameEn, href: L(`/category/${c.slug}`) })),
      },
      {
        title: dict.nav.byOccasion,
        links: OCCASIONS.map((o) => ({ label: name(o), href: L(`/sarees?occasion=${o.key}`) })),
      },
    ] satisfies NavGroup[],
    primary: [
      { label: dict.nav.newArrivals, href: L("/sarees?sort=newest") },
      { label: dict.nav.bridal, href: L("/category/bridal") },
      { label: dict.nav.collections, href: L("/collections") },
      { label: dict.nav.ourStory, href: L("/our-story") },
    ],
    allSarees: { label: dict.nav.allSarees, href: L("/sarees") },
  };
}
