"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { previewSourceProductAction, type SourceImportResult } from "@/features/admin/source-import";
import { inputCls } from "./ui";

const SOURCE_PAGES = [
  { name: "Mita 12 Hand Print Saree Wholesale · Shodagor", url: "https://www.shodagor.com/index.php/product/mita-12-hand-print-saree-wholesale" },
  { name: "Resom Jamdani Saree (Original) · Shodagor", url: "https://shodagor.com/index.php/product/resom-jamdani-saree-original-2" },
  { name: "BoishakhiCharm Half Silk Saree · Sajo Bangalira Sajo", url: "https://sajobangalirasajo.com/product/premium-quality-soft-half-silk-saree-boishakhicharm/" },
  { name: "Arong Semi Cotton Tat Saree · Sajo Bangalira Sajo", url: "https://sajobangalirasajo.com/product/arong-semi-cotton-tat-orangey-yellow-saree-soft-quality-11/" },
];

export function SourceProductImporter() {
  const [state, action, pending] = useActionState<SourceImportResult, FormData>(previewSourceProductAction, null);
  const [sourceUrl, setSourceUrl] = useState("");
  const preview = state?.ok ? state.preview : null;
  const draftUrl = preview
    ? `/admin/products/new?${new URLSearchParams({ sourceUrl: preview.url, sourceTitle: preview.title, sourceDescription: preview.description }).toString()}`
    : null;

  return (
    <div className="max-w-3xl space-y-5">
      <form action={action} className="space-y-3">
        <label htmlFor="sourceUrl" className="block text-sm font-medium">Supplier product page URL</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input id="sourceUrl" name="sourceUrl" type="url" required value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} className={inputCls} placeholder="https://www.shodagor.com/index.php/product/…" />
          <button disabled={pending} className="btn-primary min-h-11 shrink-0 px-5">{pending ? "Fetching…" : "Fetch product details"}</button>
        </div>
        <p className="text-xs text-ink-soft">Supported supplier sites: Shodagor, SB Collections and Sajo Bangalira Sajo.</p>
        <div className="space-y-2 border-t border-line pt-3">
          <p className="text-xs font-medium">Product pages found</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {SOURCE_PAGES.map((source) => (
              <li key={source.url}>
                <button type="button" onClick={() => setSourceUrl(source.url)} className="text-left text-xs underline decoration-ink-soft underline-offset-2 hover:text-burgundy">{source.name}</button>
              </li>
            ))}
          </ul>
        </div>
      </form>

      {state?.message ? <p role="status" className={state.ok ? "text-sm text-success" : "text-sm text-danger"}>{state.message}</p> : null}

      {preview && draftUrl ? (
        <section className="space-y-3 border border-line bg-white p-5" aria-label="Fetched supplier product details">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-soft">Fetched preview · verify before publishing</p>
          <h2 className="font-display text-2xl">{preview.title}</h2>
          {preview.description ? <p className="whitespace-pre-wrap text-sm text-ink-soft">{preview.description}</p> : <p className="text-sm text-ink-soft">No description was available from the page.</p>}
          {preview.price ? <p className="text-sm">Supplier page price: <strong>{preview.currency === "BDT" ? "৳" : `${preview.currency ?? ""} `}{preview.price}</strong> <span className="text-ink-soft">· check the live source price and wholesale terms</span></p> : null}
          <p className="break-all text-xs"><a href={preview.url} target="_blank" rel="noreferrer" className="underline">Open original supplier page ↗</a></p>
          <p className="text-xs text-ink-soft">The source photo is not copied. Add only product photos you own or have permission to use, and confirm materials, measurements, availability, minimum order and your retail price with the supplier.</p>
          <Link href={draftUrl} className="btn-primary inline-flex min-h-11 items-center px-5">Create a draft from this page</Link>
        </section>
      ) : null}
    </div>
  );
}
