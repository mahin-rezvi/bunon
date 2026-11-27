import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { locales } from "@/i18n/config";
import { sitemapEntries } from "@/server/catalog/queries";
import { POLICIES } from "@/content/pages";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, categories, collections, articles } = await sitemapEntries();
  const entry = (path: string, lastModified?: Date, priority = 0.6): MetadataRoute.Sitemap[number] => ({
    url: `${site.url}/en${path}`,
    lastModified,
    priority,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${site.url}/${l}${path}`])) },
  });
  return [
    entry("", undefined, 1),
    entry("/sarees", undefined, 0.9),
    entry("/collections"),
    entry("/journal"),
    entry("/our-story", undefined, 0.4),
    entry("/guide", undefined, 0.5),
    ...Object.keys(POLICIES).map((p) => entry(`/policies/${p}`, undefined, 0.3)),
    ...categories.map((c) => entry(`/category/${c.slug}`, c.updatedAt, 0.8)),
    ...collections.map((c) => entry(`/collections/${c.slug}`, c.updatedAt, 0.7)),
    ...products.map((p) => entry(`/product/${p.slug}`, p.updatedAt, 0.8)),
    ...articles.map((a) => entry(`/journal/${a.slug}`, a.updatedAt, 0.5)),
  ];
}
