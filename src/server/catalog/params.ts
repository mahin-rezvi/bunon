/**
 * URL ⇄ listing-filter conversion. Filters live in the query string so they survive
 * reloads, back/forward navigation and shared links. Unknown values are dropped.
 */
import { COLOR_FAMILIES, FABRICS, OCCASIONS, SORTS, WEAVES, keysOf, type SortKey } from "@/lib/catalog-options";

export type ListingFilters = {
  q: string;
  fabric: string[];
  weave: string[];
  color: string[];
  occasion: string[];
  /** Whole taka (URL-facing); converted to minor units in the query. */
  min: number | null;
  max: number | null;
  inStock: boolean;
  sort: SortKey;
  page: number;
};

export type RawSearchParams = Record<string, string | string[] | undefined>;

const FABRIC_KEYS = new Set(keysOf(FABRICS));
const WEAVE_KEYS = new Set(keysOf(WEAVES));
const COLOR_KEYS = new Set(keysOf(COLOR_FAMILIES));
const OCCASION_KEYS = new Set(keysOf(OCCASIONS));

function list(value: string | string[] | undefined, allowed: Set<string>): string[] {
  const values = (Array.isArray(value) ? value : value ? [value] : []).flatMap((v) => v.split(","));
  return [...new Set(values.map((v) => v.trim()).filter((v) => allowed.has(v)))].sort();
}

function int(value: string | string[] | undefined, max: number): number | null {
  const v = Array.isArray(value) ? value[0] : value;
  if (!v || !/^\d{1,7}$/.test(v)) return null;
  const n = Number(v);
  return n <= max ? n : null;
}

export function parseListingParams(sp: RawSearchParams): ListingFilters {
  const qRaw = Array.isArray(sp.q) ? sp.q[0] : sp.q;
  const q = (qRaw ?? "").trim().slice(0, 80);
  const sortRaw = Array.isArray(sp.sort) ? sp.sort[0] : sp.sort;
  const defaultSort: SortKey = q ? "relevance" : "newest";
  const sort = (SORTS as readonly string[]).includes(sortRaw ?? "") ? (sortRaw as SortKey) : defaultSort;
  return {
    q,
    fabric: list(sp.fabric, FABRIC_KEYS),
    weave: list(sp.weave, WEAVE_KEYS),
    color: list(sp.color, COLOR_KEYS),
    occasion: list(sp.occasion, OCCASION_KEYS),
    min: int(sp.min, 10_000_000),
    max: int(sp.max, 10_000_000),
    inStock: sp.stock === "1",
    sort: sort === "relevance" && !q ? "newest" : sort,
    page: Math.max(1, Math.min(int(sp.page, 10_000) ?? 1, 10_000)),
  };
}

/** Serialise filters back to a stable, canonical query string. */
export function toSearchParams(f: Partial<ListingFilters>): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  for (const key of ["fabric", "weave", "color", "occasion"] as const) {
    const values = f[key];
    if (values && values.length) p.set(key, values.join(","));
  }
  if (f.min != null) p.set("min", String(f.min));
  if (f.max != null) p.set("max", String(f.max));
  if (f.inStock) p.set("stock", "1");
  if (f.sort && f.sort !== (f.q ? "relevance" : "newest")) p.set("sort", f.sort);
  if (f.page && f.page > 1) p.set("page", String(f.page));
  return p;
}

export function activeFilterCount(f: ListingFilters): number {
  return f.fabric.length + f.weave.length + f.color.length + f.occasion.length + (f.min != null ? 1 : 0) + (f.max != null ? 1 : 0) + (f.inStock ? 1 : 0);
}
