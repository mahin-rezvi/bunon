"use client";

import { useActionState } from "react";
import { adjustStockAction, saveVariantAction } from "@/features/admin/products";
import { COLOR_FAMILIES } from "@/lib/catalog-options";
import { inputCls, labelCls } from "./ui";

export type VariantValues = {
  id?: string; sku: string; colorNameEn: string; colorNameBn: string; colorHex: string; colorFamily: string;
  price: string; compareAt: string; lowStockThreshold: number; isActive: boolean; stock?: number;
};

export function VariantEditor({ productId, v }: { productId: string; v: VariantValues }) {
  const [state, action, pending] = useActionState(saveVariantAction, null);
  const [stockState, stockAction, stockPending] = useActionState(adjustStockAction, null);
  const f = (name: keyof VariantValues, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`${v.id ?? "new"}-${name}`} className={labelCls}>{label}</label>
      <input id={`${v.id ?? "new"}-${name}`} name={name} defaultValue={String(v[name] ?? "")} className={inputCls} {...props} />
    </div>
  );
  return (
    <div className="border border-line bg-paper p-4">
      <form action={action} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <input type="hidden" name="productId" value={productId} />
        {v.id ? <input type="hidden" name="variantId" value={v.id} /> : null}
        {f("sku", "SKU", { required: true })}
        {f("colorNameEn", "Colour (EN)", { required: true })}
        {f("colorNameBn", "Colour (BN)", { required: true, lang: "bn" })}
        <div>
          <label htmlFor={`${v.id ?? "new"}-hex`} className={labelCls}>Swatch</label>
          <div className="flex gap-2">
            <input id={`${v.id ?? "new"}-hex`} name="colorHex" type="color" defaultValue={v.colorHex || "#541C30"} className="h-10 w-12 cursor-pointer border border-line-strong" />
            <select name="colorFamily" defaultValue={v.colorFamily} aria-label="Colour family (filter)" className={inputCls}>
              {COLOR_FAMILIES.map((c) => <option key={c.key} value={c.key}>{c.en}</option>)}
            </select>
          </div>
        </div>
        {f("price", "Price (৳)", { required: true, inputMode: "decimal" })}
        {f("compareAt", "Compare-at (৳, optional)", { inputMode: "decimal" })}
        {f("lowStockThreshold", "Low-stock alert at", { type: "number", min: 0 })}
        {!v.id ? f("stock" as keyof VariantValues, "Initial stock", { type: "number", min: 0, name: "initialStock", defaultValue: "0" }) : null}
        <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={v.isActive} className="accent-burgundy" />Active</label>
        <div className="flex items-end gap-3">
          <button disabled={pending} className="btn-primary min-h-10 px-4">{v.id ? "Save" : "Add variant"}</button>
          {state?.message ? <span role="status" className={state.ok ? "text-xs text-success" : "text-xs text-danger"}>{state.message}</span> : null}
        </div>
      </form>
      {v.id ? (
        <form action={stockAction} className="mt-3 flex flex-wrap items-end gap-3 border-t border-line pt-3">
          <input type="hidden" name="variantId" value={v.id} />
          <input type="hidden" name="productId" value={productId} />
          <p className="text-sm">In stock: <strong className={v.stock === 0 ? "text-danger" : ""}>{v.stock}</strong></p>
          <div><label htmlFor={`${v.id}-delta`} className={labelCls}>Adjust by (+/−)</label><input id={`${v.id}-delta`} name="delta" type="number" className={`${inputCls} w-28`} required /></div>
          <div className="flex-1"><label htmlFor={`${v.id}-note`} className={labelCls}>Reason</label><input id={`${v.id}-note`} name="note" placeholder="Restock from weaver, damaged, recount…" className={inputCls} /></div>
          <button disabled={stockPending} className="btn-secondary min-h-10 px-4">Apply</button>
          {stockState?.message ? <span role="status" className={stockState.ok ? "text-xs text-success" : "text-xs text-danger"}>{stockState.message}</span> : null}
        </form>
      ) : null}
    </div>
  );
}
