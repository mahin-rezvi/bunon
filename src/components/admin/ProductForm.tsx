"use client";

import { useActionState } from "react";
import { saveProductAction } from "@/features/admin/products";
import { FABRICS, OCCASIONS, TRANSPARENCY, WEAVES } from "@/lib/catalog-options";
import { inputCls, labelCls } from "./ui";

export type ProductFormValues = {
  id?: string; slug: string; sku: string; status: string; fabric: string; weave: string; origin: string; originVerified: boolean; sourceUrl: string;
  lengthCm: string; widthCm: string; blousePieceIncluded: boolean; blouseLengthCm: string; weightGrams: string; transparency: string;
  occasions: string[]; categoryIds: string[]; isFeatured: boolean; isHandloom: boolean;
  tr: Record<"en" | "bn", { name: string; short: string; desc: string; care: string; washing: string; styling: string; seoTitle: string; seoDesc: string }>;
};

export function ProductForm({ values: v, categories }: { values: ProductFormValues; categories: Array<{ id: string; nameEn: string }> }) {
  const [state, action, pending] = useActionState(saveProductAction, null);
  const err = (k: string) => (state?.errors?.[k] ? <p className="field-error text-xs">{state.errors[k]}</p> : null);
  const input = (name: string, label: string, defaultValue: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`p-${name}`} className={labelCls}>{label}</label>
      <input id={`p-${name}`} name={name} defaultValue={defaultValue} className={inputCls} aria-invalid={!!state?.errors?.[name]} {...props} />
      {err(name)}
    </div>
  );
  const area = (name: string, label: string, defaultValue: string, rows = 3, lang?: string) => (
    <div>
      <label htmlFor={`p-${name}`} className={labelCls}>{label}</label>
      <textarea id={`p-${name}`} name={name} defaultValue={defaultValue} rows={rows} lang={lang} className={`${inputCls} min-h-0`} aria-invalid={!!state?.errors?.[name]} />
      {err(name)}
    </div>
  );
  const check = (name: string, label: string, checked: boolean) => (
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={name} defaultChecked={checked} className="accent-burgundy" />{label}</label>
  );

  return (
    <form action={action} className="space-y-6">
      {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
      {state?.message ? <p role="status" className={state.ok ? "text-sm text-success" : "text-sm text-danger"}>{state.message}</p> : null}

      <div className="grid gap-4 md:grid-cols-4">
        {input("slug", "URL slug", v.slug, { required: true })}
        {input("sku", "Base SKU", v.sku, { required: true })}
        <div>
          <label htmlFor="p-status" className={labelCls}>Status</label>
          <select id="p-status" name="status" defaultValue={v.status} className={inputCls}>
            <option value="DRAFT">Draft (hidden)</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived (hidden)</option>
          </select>
        </div>
        <div className="flex flex-col justify-end gap-2 pb-1">{check("isFeatured", "Featured", v.isFeatured)}{check("isHandloom", "Handloom", v.isHandloom)}</div>
      </div>

      <div className="max-w-3xl">
        {input("sourceUrl", "Original supplier product page", v.sourceUrl, { type: "url", placeholder: "https://…" })}
        <p className="mt-1 text-xs text-ink-soft">Kept for admin invoices; shoppers will not see this supplier link.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div>
          <label htmlFor="p-fabric" className={labelCls}>Fabric</label>
          <select id="p-fabric" name="fabric" defaultValue={v.fabric} className={inputCls}>{FABRICS.map((o) => <option key={o.key} value={o.key}>{o.en}</option>)}</select>
        </div>
        <div>
          <label htmlFor="p-weave" className={labelCls}>Weave / craft</label>
          <select id="p-weave" name="weave" defaultValue={v.weave} className={inputCls}>{WEAVES.map((o) => <option key={o.key} value={o.key}>{o.en}</option>)}</select>
        </div>
        <div>
          <label htmlFor="p-transparency" className={labelCls}>Transparency</label>
          <select id="p-transparency" name="transparency" defaultValue={v.transparency} className={inputCls}>
            <option value="">Not specified</option>{TRANSPARENCY.map((o) => <option key={o.key} value={o.key}>{o.en}</option>)}
          </select>
        </div>
        <div>
          {input("origin", "Origin", v.origin, { placeholder: "e.g. Tangail" })}
          <div className="mt-1">{check("originVerified", "Origin verified (shown to shoppers)", v.originVerified)}</div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        {input("lengthCm", "Length (cm)", v.lengthCm, { type: "number", min: 0 })}
        {input("widthCm", "Width (cm)", v.widthCm, { type: "number", min: 0 })}
        {input("weightGrams", "Weight (g)", v.weightGrams, { type: "number", min: 0 })}
        <div className="flex items-end pb-2">{check("blousePieceIncluded", "Blouse piece included", v.blousePieceIncluded)}</div>
        {input("blouseLengthCm", "Blouse piece (cm)", v.blouseLengthCm, { type: "number", min: 0 })}
      </div>

      <fieldset>
        <legend className={labelCls}>Occasions</legend>
        <div className="flex flex-wrap gap-4">{OCCASIONS.map((o) => <label key={o.key} className="flex items-center gap-2 text-sm"><input type="checkbox" name="occasions" value={o.key} defaultChecked={v.occasions.includes(o.key)} className="accent-burgundy" />{o.en}</label>)}</div>
      </fieldset>
      <fieldset>
        <legend className={labelCls}>Categories</legend>
        <div className="flex flex-wrap gap-4">{categories.map((c) => <label key={c.id} className="flex items-center gap-2 text-sm"><input type="checkbox" name="categoryIds" value={c.id} defaultChecked={v.categoryIds.includes(c.id)} className="accent-burgundy" />{c.nameEn}</label>)}</div>
      </fieldset>

      <div className="grid gap-6 lg:grid-cols-2">
        {(["en", "bn"] as const).map((l) => {
          const s = l === "en" ? "En" : "Bn";
          const t = v.tr[l];
          return (
            <fieldset key={l} className="space-y-3 border border-line p-4" lang={l === "bn" ? "bn" : "en"}>
              <legend className="px-1 text-sm font-medium">{l === "en" ? "English" : "বাংলা"}</legend>
              {input(`name${s}`, "Name", t.name, { required: true })}
              {area(`short${s}`, "Short description", t.short, 2)}
              {area(`desc${s}`, "Description / story", t.desc, 5)}
              {area(`care${s}`, "Care instructions", t.care, 3)}
              {area(`washing${s}`, "Washing (optional)", t.washing, 2)}
              {area(`styling${s}`, "Styling notes (optional)", t.styling, 2)}
              {input(`seoTitle${s}`, "SEO title (optional, ≤70)", t.seoTitle, { maxLength: 70 })}
              {input(`seoDesc${s}`, "SEO description (optional, ≤160)", t.seoDesc, { maxLength: 160 })}
            </fieldset>
          );
        })}
      </div>

      <p className="text-xs text-ink-soft">Only describe materials, origin and craft you can substantiate. Unverified origins are never shown to shoppers.</p>
      <button disabled={pending} className="btn-primary">{v.id ? "Save product" : "Create product"}</button>
    </form>
  );
}
