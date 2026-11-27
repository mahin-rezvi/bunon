"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Drawer } from "@/components/ui/Drawer";
import { IconFilter } from "@/components/ui/Icons";
import { parseListingParams, toSearchParams, type ListingFilters, type RawSearchParams } from "@/server/catalog/params";
import { t } from "@/i18n/format";

type Opt = { key: string; label: string; hex?: string };
type Strings = {
  filters: string; clearAll: string; showResults: string; fabric: string; weave: string; color: string; occasion: string;
  price: string; priceMin: string; priceMax: string; availability: string; inStockOnly: string; apply: string; close: string;
};

function formToFilters(form: HTMLFormElement, base: ListingFilters): ListingFilters {
  const fd = new FormData(form);
  const raw: RawSearchParams = {};
  for (const key of ["fabric", "weave", "color", "occasion"]) raw[key] = fd.getAll(key).map(String);
  for (const key of ["min", "max", "stock"]) {
    const v = fd.get(key);
    if (typeof v === "string" && v) raw[key] = v;
  }
  const parsed = parseListingParams(raw);
  return { ...parsed, q: base.q, sort: base.sort, page: 1 };
}

export function FilterPanel({
  basePath,
  filters,
  total,
  options,
  strings: s,
  hideFabric = false,
  hideWeave = false,
}: {
  basePath: string;
  filters: ListingFilters;
  total: number;
  options: { fabric: Opt[]; weave: Opt[]; color: Opt[]; occasion: Opt[] };
  strings: Strings;
  hideFabric?: boolean;
  hideWeave?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const desktopForm = useRef<HTMLFormElement>(null);
  const activeCount =
    filters.fabric.length + filters.weave.length + filters.color.length + filters.occasion.length + (filters.min != null ? 1 : 0) + (filters.max != null ? 1 : 0) + (filters.inStock ? 1 : 0);

  const navigate = (f: ListingFilters) => {
    const qs = toSearchParams(f).toString();
    startTransition(() => router.push(`${basePath}${qs ? `?${qs}` : ""}`, { scroll: false }));
  };

  const formKey = toSearchParams(filters).toString();
  const clearHref = `${basePath}${filters.q ? `?q=${encodeURIComponent(filters.q)}` : ""}`;

  const groups = (
    idPrefix: string,
  ) => (
    <>
      {filters.q ? <input type="hidden" name="q" value={filters.q} /> : null}
      {([
        ["fabric", s.fabric, options.fabric, hideFabric],
        ["weave", s.weave, options.weave, hideWeave],
        ["occasion", s.occasion, options.occasion, false],
      ] as const).map(([name, label, opts, hidden]) =>
        hidden ? null : (
          <fieldset key={name} className="border-t border-line py-5">
            <legend className="eyebrow float-left mb-3 w-full">{label}</legend>
            <div className="clear-both grid grid-cols-2 gap-x-3 gap-y-1 lg:grid-cols-1">
              {opts.map((o) => (
                <label key={o.key} className="flex min-h-10 cursor-pointer items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    name={name}
                    value={o.key}
                    defaultChecked={(filters[name] as string[]).includes(o.key)}
                    className="size-4.5 accent-burgundy"
                    id={`${idPrefix}-${name}-${o.key}`}
                  />
                  {o.label}
                </label>
              ))}
            </div>
          </fieldset>
        ),
      )}
      <fieldset className="border-t border-line py-5">
        <legend className="eyebrow float-left mb-3 w-full">{s.color}</legend>
        <div className="clear-both flex flex-wrap gap-2">
          {options.color.map((o) => (
            <label key={o.key} className="relative cursor-pointer" title={o.label}>
              <input type="checkbox" name="color" value={o.key} defaultChecked={filters.color.includes(o.key)} className="peer sr-only" />
              <span
                className="block size-9 rounded-full border border-line-strong ring-offset-2 ring-offset-ivory peer-checked:ring-2 peer-checked:ring-burgundy peer-focus-visible:outline-2 peer-focus-visible:outline-burgundy"
                style={{ background: o.hex }}
              />
              <span className="sr-only">{o.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="border-t border-line py-5">
        <legend className="eyebrow float-left mb-3 w-full">{s.price}</legend>
        <div className="clear-both flex items-center gap-2">
          <label className="flex-1">
            <span className="sr-only">{s.priceMin}</span>
            <input name="min" type="number" inputMode="numeric" min={0} step={100} placeholder={s.priceMin} defaultValue={filters.min ?? ""} className="field min-h-11" />
          </label>
          <span aria-hidden>–</span>
          <label className="flex-1">
            <span className="sr-only">{s.priceMax}</span>
            <input name="max" type="number" inputMode="numeric" min={0} step={100} placeholder={s.priceMax} defaultValue={filters.max ?? ""} className="field min-h-11" />
          </label>
        </div>
      </fieldset>
      <fieldset className="border-t border-line py-5">
        <legend className="eyebrow float-left mb-3 w-full">{s.availability}</legend>
        <label className="clear-both flex min-h-10 cursor-pointer items-center gap-3 text-sm">
          <input type="checkbox" name="stock" value="1" defaultChecked={filters.inStock} className="size-4.5 accent-burgundy" />
          {s.inStockOnly}
        </label>
      </fieldset>
    </>
  );

  return (
    <>
      {/* Mobile: drawer */}
      <div className="lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="btn-secondary min-h-11 px-4" aria-haspopup="dialog">
          <IconFilter className="size-4" />
          {s.filters}
          {activeCount ? <span className="grid size-5 place-items-center rounded-full bg-burgundy text-[0.7rem] text-ivory">{activeCount}</span> : null}
        </button>
        <Drawer
          open={open}
          onClose={() => setOpen(false)}
          title={s.filters}
          closeLabel={s.close}
          side="left"
        >
          <form
            key={formKey}
            action={basePath}
            method="get"
            className="px-5 pb-28"
            onSubmit={(e) => {
              e.preventDefault();
              navigate(formToFilters(e.currentTarget, filters));
              setOpen(false);
            }}
          >
            {groups("m")}
            <div className="fixed inset-x-0 bottom-0 flex gap-3 border-t border-line bg-paper p-4" style={{ width: "min(100vw, 26rem)" }}>
              <a href={clearHref} className="btn-ghost flex-1 underline underline-offset-4">
                {s.clearAll}
              </a>
              <button type="submit" className="btn-primary flex-[2]">
                {t(s.showResults, { count: total })}
              </button>
            </div>
          </form>
        </Drawer>
      </div>

      {/* Desktop: sidebar, applies on change */}
      <form
        key={formKey}
        ref={desktopForm}
        action={basePath}
        method="get"
        aria-label={s.filters}
        aria-busy={pending}
        className="hidden lg:block"
        onChange={(e) => {
          const target = e.target as unknown as HTMLInputElement;
          if (target.type === "number") return; // price applies on blur/submit
          navigate(formToFilters(e.currentTarget, filters));
        }}
        onSubmit={(e) => {
          e.preventDefault();
          navigate(formToFilters(e.currentTarget, filters));
        }}
      >
        <div className="flex items-center justify-between pb-4">
          <h2 className="font-display text-2xl">{s.filters}</h2>
          {activeCount ? (
            <a href={clearHref} className="text-sm underline underline-offset-4 hover:text-burgundy">
              {s.clearAll}
            </a>
          ) : null}
        </div>
        {groups("d")}
        <button type="submit" className="btn-secondary mt-2 w-full">
          {s.apply}
        </button>
      </form>
    </>
  );
}
