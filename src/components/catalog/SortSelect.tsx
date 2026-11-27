"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toSearchParams, type ListingFilters } from "@/server/catalog/params";
import type { SortKey } from "@/lib/catalog-options";

export function SortSelect({
  basePath,
  filters,
  label,
  options,
}: {
  basePath: string;
  filters: ListingFilters;
  label: string;
  options: Array<{ key: SortKey; label: string }>;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-ink-soft max-sm:sr-only">{label}</span>
      <select
        name="sort"
        defaultValue={filters.sort}
        className="field min-h-11 w-auto py-2 pr-8 text-sm"
        onChange={(e) => {
          const qs = toSearchParams({ ...filters, sort: e.target.value as SortKey, page: 1 }).toString();
          startTransition(() => router.push(`${basePath}${qs ? `?${qs}` : ""}`, { scroll: false }));
        }}
      >
        {options.map((o) => (
          <option key={o.key} value={o.key}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
