import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import type { Locale } from "@/i18n/config";
import type { Prisma } from "@generated/prisma/client";
import { cardSelect, pickTranslation, toCard, type ProductCardDTO } from "./dto";
import type { ListingFilters } from "./params";

export const PAGE_SIZE = 24;

const published: Prisma.ProductWhereInput = { status: "PUBLISHED" };

function escapeLike(q: string) {
  return q.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/**
 * Ranked product ids for a free-text query (English + Bangla names, SKU, fabric, weave).
 * Uses pg_trgm similarity, so small typos ("jamdany") still match. Returns ids only.
 */
async function searchProductIds(q: string): Promise<string[]> {
  const like = `%${escapeLike(q)}%`;
  const rows = await db.$queryRaw<Array<{ id: string }>>`
    SELECT p."id"
    FROM "Product" p
    JOIN "ProductTranslation" t ON t."productId" = p."id"
    WHERE p."status" = 'PUBLISHED'
      AND (t."name" ILIKE ${like} OR p."sku" ILIKE ${like} OR p."fabric" ILIKE ${like}
           OR p."weave" ILIKE ${like} OR ${q} <% t."name")
    GROUP BY p."id"
    ORDER BY MAX(GREATEST(
      word_similarity(${q}, t."name"),
      CASE WHEN t."name" ILIKE ${like} THEN 0.9 ELSE 0 END,
      CASE WHEN p."sku" ILIKE ${like} THEN 1 ELSE 0 END,
      CASE WHEN p."weave" ILIKE ${like} OR p."fabric" ILIKE ${like} THEN 0.6 ELSE 0 END
    )) DESC, MAX(p."salesCount") DESC
    LIMIT 2000`;
  return rows.map((r) => r.id);
}

export type ListingScope = { categorySlug?: string; collectionSlug?: string };

export async function listProducts(locale: Locale, f: ListingFilters, scope: ListingScope = {}) {
  const searchIds = f.q ? await searchProductIds(f.q) : null;

  const variantFilter: Prisma.ProductVariantWhereInput = { isActive: true };
  if (f.color.length) variantFilter.colorFamily = { in: f.color };
  if (f.inStock) variantFilter.stock = { gt: 0 };

  const where: Prisma.ProductWhereInput = {
    ...published,
    ...(searchIds ? { id: { in: searchIds } } : {}),
    ...(f.fabric.length ? { fabric: { in: f.fabric } } : {}),
    ...(f.weave.length ? { weave: { in: f.weave } } : {}),
    ...(f.occasion.length ? { occasions: { hasSome: f.occasion } } : {}),
    ...(f.min != null || f.max != null
      ? { minPriceMinor: { ...(f.min != null ? { gte: f.min * 100 } : {}), ...(f.max != null ? { lte: f.max * 100 } : {}) } }
      : {}),
    ...(f.color.length || f.inStock ? { variants: { some: variantFilter } } : {}),
    ...(scope.categorySlug ? { categories: { some: { category: { slug: scope.categorySlug } } } } : {}),
    ...(scope.collectionSlug ? { collections: { some: { collection: { slug: scope.collectionSlug } } } } : {}),
  };

  const skip = (f.page - 1) * PAGE_SIZE;
  const total = await db.product.count({ where });

  let rows;
  if (f.sort === "relevance" && searchIds) {
    // Page through the ranked ids, then hydrate just that page.
    const matching = await db.product.findMany({ where, select: { id: true } });
    const allowed = new Set(matching.map((m) => m.id));
    const pageIds = searchIds.filter((id) => allowed.has(id)).slice(skip, skip + PAGE_SIZE);
    const hydrated = await db.product.findMany({ where: { id: { in: pageIds } }, select: cardSelect(locale) });
    const byId = new Map(hydrated.map((h) => [h.id, h]));
    rows = pageIds.map((id) => byId.get(id)!).filter(Boolean);
  } else {
    const orderBy: Prisma.ProductOrderByWithRelationInput[] =
      f.sort === "price_asc"
        ? [{ minPriceMinor: "asc" }, { id: "asc" }]
        : f.sort === "price_desc"
          ? [{ minPriceMinor: "desc" }, { id: "asc" }]
          : f.sort === "popular"
            ? [{ salesCount: "desc" }, { publishedAt: "desc" }, { id: "asc" }]
            : [{ publishedAt: "desc" }, { id: "asc" }];
    rows = await db.product.findMany({ where, orderBy, skip, take: PAGE_SIZE, select: cardSelect(locale) });
  }

  return {
    products: rows.map((r) => toCard(r, locale)),
    total,
    page: f.page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function productRail(locale: Locale, kind: "new" | "bestsellers" | "featured", take = 8): Promise<ProductCardDTO[]> {
  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    kind === "bestsellers" ? [{ salesCount: "desc" }, { publishedAt: "desc" }] : [{ publishedAt: "desc" }];
  const rows = await db.product.findMany({
    where: { ...published, ...(kind === "featured" ? { isFeatured: true } : {}) },
    orderBy,
    take,
    select: cardSelect(locale),
  });
  return rows.map((r) => toCard(r, locale));
}

export const getCategories = cache(async () =>
  db.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
);

export const getCategory = cache(async (slug: string) =>
  db.category.findFirst({ where: { slug, isActive: true } }),
);

export const getCollections = cache(async () =>
  db.collection.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
);

export const getCollection = cache(async (slug: string) =>
  db.collection.findFirst({ where: { slug, isActive: true } }),
);

export async function getFeaturedCollection(locale: Locale) {
  const collection = await db.collection.findFirst({
    where: { isActive: true, isFeatured: true },
    orderBy: { sortOrder: "asc" },
    include: {
      products: {
        where: { product: published },
        orderBy: { position: "asc" },
        take: 4,
        select: { product: { select: cardSelect(locale) } },
      },
    },
  });
  if (!collection) return null;
  return { ...collection, cards: collection.products.map((p) => toCard(p.product, locale)) };
}

export const getProductBySlug = cache(async (slug: string, locale: Locale) => {
  const product = await db.product.findFirst({
    where: { slug, ...published },
    include: {
      translations: { where: { locale: { in: [locale, "en"] } } },
      variants: { where: { isActive: true }, orderBy: { position: "asc" } },
      images: { orderBy: { position: "asc" } },
      categories: { include: { category: true } },
    },
  });
  if (!product) return null;
  const translation = pickTranslation(product.translations, locale);
  if (!translation) return null;
  return { ...product, translation };
});

export async function getApprovedReviews(productId: string, take = 10) {
  return db.review.findMany({
    where: { productId, status: "APPROVED" },
    orderBy: { createdAt: "desc" },
    take,
    select: { id: true, rating: true, title: true, body: true, verifiedPurchase: true, createdAt: true, user: { select: { name: true } } },
  });
}

export async function getLatestApprovedReviews(take = 6) {
  return db.review.findMany({
    where: { status: "APPROVED", rating: { gte: 4 } },
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true, rating: true, title: true, body: true, verifiedPurchase: true,
      user: { select: { name: true } },
      product: { select: { slug: true, translations: { select: { locale: true, name: true } } } },
    },
  });
}

export async function relatedProducts(locale: Locale, product: { id: string; weave: string; fabric: string }, take = 4) {
  const rows = await db.product.findMany({
    where: { ...published, id: { not: product.id }, OR: [{ weave: product.weave }, { fabric: product.fabric }] },
    orderBy: [{ salesCount: "desc" }, { publishedAt: "desc" }],
    take,
    select: cardSelect(locale),
  });
  return rows.map((r) => toCard(r, locale));
}

export async function getHomeBanner() {
  return db.banner.findFirst({ where: { placement: "home-hero", isActive: true }, orderBy: { position: "asc" } });
}

export async function getPublishedArticles(take?: number) {
  return db.article.findMany({
    where: { status: "PUBLISHED", publishedAt: { lte: new Date() } },
    orderBy: { publishedAt: "desc" },
    ...(take ? { take } : {}),
  });
}

export const getArticle = cache(async (slug: string) =>
  db.article.findFirst({ where: { slug, status: "PUBLISHED", publishedAt: { lte: new Date() } } }),
);

export async function getShippingZones() {
  return db.shippingZone.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
}

/** For sitemap.xml */
export async function sitemapEntries() {
  const [products, categories, collections, articles] = await Promise.all([
    db.product.findMany({ where: published, select: { slug: true, updatedAt: true } }),
    db.category.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
    db.collection.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
    db.article.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
  ]);
  return { products, categories, collections, articles };
}
