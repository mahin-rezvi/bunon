import type { Locale } from "@/i18n/config";
import type { Prisma } from "@generated/prisma/client";

/** Minimal, serialisable product-card shape sent to the client. */
export type ProductCardDTO = {
  id: string;
  slug: string;
  name: string;
  fabric: string;
  weave: string;
  priceMinor: number;
  compareAtMinor: number | null;
  inStock: boolean;
  image: { url: string; alt: string; width: number; height: number } | null;
  hoverImage: { url: string; alt: string; width: number; height: number } | null;
  colors: Array<{ hex: string; name: string }>;
  /** Present only when the purchase choice is unambiguous (one active, in-stock variant). */
  quickAddVariantId: string | null;
  ratingAverage: number | null;
  ratingCount: number;
};

export const cardSelect = (locale: Locale) =>
  ({
    id: true,
    slug: true,
    fabric: true,
    weave: true,
    ratingCount: true,
    ratingSum: true,
    translations: { where: { locale: { in: [locale, "en"] } }, select: { locale: true, name: true } },
    variants: {
      where: { isActive: true },
      orderBy: { position: "asc" },
      select: { id: true, priceMinor: true, compareAtMinor: true, stock: true, colorHex: true, colorNameEn: true, colorNameBn: true },
    },
    images: {
      where: { kind: { in: ["GALLERY", "DETAIL"] } },
      orderBy: { position: "asc" },
      take: 2,
      select: { url: true, altEn: true, altBn: true, width: true, height: true },
    },
  }) satisfies Prisma.ProductSelect;

type CardRow = {
  id: string;
  slug: string;
  fabric: string;
  weave: string;
  ratingCount: number;
  ratingSum: number;
  translations: Array<{ locale: string; name: string }>;
  variants: Array<{ id: string; priceMinor: number; compareAtMinor: number | null; stock: number; colorHex: string; colorNameEn: string; colorNameBn: string }>;
  images: Array<{ url: string; altEn: string; altBn: string; width: number; height: number }>;
};

export function pickTranslation<T extends { locale: string }>(rows: T[], locale: Locale): T | undefined {
  return rows.find((r) => r.locale === locale) ?? rows.find((r) => r.locale === "en") ?? rows[0];
}

export function toCard(row: CardRow, locale: Locale): ProductCardDTO {
  const name = pickTranslation(row.translations, locale)?.name ?? row.slug;
  const inStockVariants = row.variants.filter((v) => v.stock > 0);
  const priced = inStockVariants.length ? inStockVariants : row.variants;
  const cheapest = priced.reduce<CardRow["variants"][number] | null>(
    (best, v) => (!best || v.priceMinor < best.priceMinor ? v : best),
    null,
  );
  const img = (i: number) => {
    const im = row.images[i];
    return im ? { url: im.url, alt: locale === "bn" ? im.altBn : im.altEn, width: im.width, height: im.height } : null;
  };
  return {
    id: row.id,
    slug: row.slug,
    name,
    fabric: row.fabric,
    weave: row.weave,
    priceMinor: cheapest?.priceMinor ?? 0,
    compareAtMinor: cheapest?.compareAtMinor ?? null,
    inStock: inStockVariants.length > 0,
    image: img(0),
    hoverImage: img(1),
    colors: row.variants.map((v) => ({ hex: v.colorHex, name: locale === "bn" ? v.colorNameBn : v.colorNameEn })),
    quickAddVariantId: row.variants.length === 1 && inStockVariants.length === 1 ? inStockVariants[0]!.id : null,
    ratingAverage: row.ratingCount ? Math.round((row.ratingSum / row.ratingCount) * 10) / 10 : null,
    ratingCount: row.ratingCount,
  };
}
