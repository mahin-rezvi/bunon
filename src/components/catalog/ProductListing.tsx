import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/types";
import { COLOR_FAMILIES, FABRICS, OCCASIONS, WEAVES, optionLabel, type SortKey } from "@/lib/catalog-options";
import { toSearchParams, type ListingFilters } from "@/server/catalog/params";
import type { ProductCardDTO } from "@/server/catalog/dto";
import { t, localDigits } from "@/i18n/format";
import { ProductCard } from "./ProductCard";
import { FilterPanel } from "./FilterPanel";
import { SortSelect } from "./SortSelect";
import { IconClose, IconSearch } from "@/components/ui/Icons";

/** Complete server-rendered listing: search, filters, active chips, sort, grid, pagination. */
export function ProductListing({
  locale,
  dict,
  basePath,
  filters,
  result,
  hideFabric,
  hideWeave,
}: {
  locale: Locale;
  dict: Dictionary;
  basePath: string;
  filters: ListingFilters;
  result: { products: ProductCardDTO[]; total: number; page: number; pageCount: number };
  hideFabric?: boolean;
  hideWeave?: boolean;
}) {
  const c = dict.catalog;
  const lbl = (o: { en: string; bn: string }) => (locale === "bn" ? o.bn : o.en);
  const href = (f: Partial<ListingFilters>) => {
    const qs = toSearchParams({ ...filters, ...f }).toString();
    return `${basePath}${qs ? `?${qs}` : ""}`;
  };

  const chips: Array<{ label: string; href: string }> = [
    ...filters.fabric.map((k) => ({ label: optionLabel(FABRICS, k, locale), href: href({ fabric: filters.fabric.filter((x) => x !== k), page: 1 }) })),
    ...filters.weave.map((k) => ({ label: optionLabel(WEAVES, k, locale), href: href({ weave: filters.weave.filter((x) => x !== k), page: 1 }) })),
    ...filters.color.map((k) => ({ label: optionLabel(COLOR_FAMILIES, k, locale), href: href({ color: filters.color.filter((x) => x !== k), page: 1 }) })),
    ...filters.occasion.map((k) => ({ label: optionLabel(OCCASIONS, k, locale), href: href({ occasion: filters.occasion.filter((x) => x !== k), page: 1 }) })),
    ...(filters.min != null ? [{ label: `≥ ৳${localDigits(filters.min, locale)}`, href: href({ min: null, page: 1 }) }] : []),
    ...(filters.max != null ? [{ label: `≤ ৳${localDigits(filters.max, locale)}`, href: href({ max: null, page: 1 }) }] : []),
    ...(filters.inStock ? [{ label: c.inStockOnly, href: href({ inStock: false, page: 1 }) }] : []),
  ];

  const sortKeys: SortKey[] = filters.q ? ["relevance", "newest", "popular", "price_asc", "price_desc"] : ["newest", "popular", "price_asc", "price_desc"];

  return (
    <div className="lg:grid lg:grid-cols-[15rem_1fr] lg:gap-12">
      <aside className="lg:sticky lg:top-28 lg:max-h-[calc(100dvh-8rem)] lg:self-start lg:overflow-y-auto lg:pr-2 lg:pb-8">
        <FilterPanel
          basePath={basePath}
          filters={filters}
          total={result.total}
          hideFabric={hideFabric}
          hideWeave={hideWeave}
          options={{
            fabric: FABRICS.map((o) => ({ key: o.key, label: lbl(o) })),
            weave: WEAVES.map((o) => ({ key: o.key, label: lbl(o) })),
            color: COLOR_FAMILIES.map((o) => ({ key: o.key, label: lbl(o), hex: o.hex })),
            occasion: OCCASIONS.map((o) => ({ key: o.key, label: lbl(o) })),
          }}
          strings={{ ...c, close: dict.common.close }}
        />
      </aside>

      <div className="min-w-0">
        <form id="search" action={basePath} method="get" role="search" className="relative mb-5 max-lg:mt-4 lg:hidden">
          <label htmlFor="listing-search" className="sr-only">{dict.nav.search}</label>
          <input id="listing-search" name="q" type="search" defaultValue={filters.q} placeholder={dict.nav.searchPlaceholder} className="field pr-12" />
          <button type="submit" aria-label={dict.nav.search} className="absolute top-0 right-0 grid size-12 place-items-center"><IconSearch /></button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <p className="text-sm text-ink-soft" aria-live="polite">
            {filters.q ? <>{t(c.searchResultsFor, { q: filters.q })} · </> : null}
            {result.total === 1 ? c.resultsOne : t(c.results, { count: localDigits(result.total, locale) })}
          </p>
          <SortSelect basePath={basePath} filters={filters} label={c.sort} options={sortKeys.map((k) => ({ key: k, label: c.sortOptions[k] }))} />
        </div>

        {chips.length ? (
          <ul className="flex flex-wrap gap-2 py-4" aria-label={c.filters}>
            {chips.map((chip) => (
              <li key={chip.href + chip.label}>
                <Link href={chip.href} scroll={false} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line-strong bg-paper px-3 text-sm hover:border-burgundy">
                  {chip.label}
                  <IconClose className="size-3.5" />
                  <span className="sr-only">({dict.common.remove})</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}

        {result.products.length ? (
          <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 xl:grid-cols-4 lg:gap-x-6">
            {result.products.map((p, i) => (
              <li key={p.id}>
                <ProductCard product={p} locale={locale} dict={dict} priority={i < 4} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="py-24 text-center">
            <p className="font-display text-3xl">{c.noResults}</p>
            <p className="mt-3 text-ink-soft">{c.noResultsHint}</p>
            <Link href={basePath} className="btn-secondary mt-8">{c.clearAll}</Link>
          </div>
        )}

        {result.pageCount > 1 ? (
          <nav aria-label="Pagination" className="mt-16 flex items-center justify-center gap-3">
            {result.page > 1 ? (
              <Link href={href({ page: result.page - 1 })} rel="prev" className="btn-secondary min-h-11 px-4">{c.previous}</Link>
            ) : null}
            <span className="text-sm text-ink-soft">
              {t(c.page, { page: localDigits(result.page, locale), total: localDigits(result.pageCount, locale) })}
            </span>
            {result.page < result.pageCount ? (
              <Link href={href({ page: result.page + 1 })} rel="next" className="btn-secondary min-h-11 px-4">{c.next}</Link>
            ) : null}
          </nav>
        ) : null}
      </div>
    </div>
  );
}
