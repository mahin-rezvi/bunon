"use client";

import Image from "next/image";
import { useActionState } from "react";
import { updateImageAction, uploadImageAction } from "@/features/admin/products";
import { inputCls, labelCls } from "./ui";

type Img = { id: string; url: string; altEn: string; kind: string; position: number; variantId: string | null };

export function ImageManager({ productId, images, variants }: { productId: string; images: Img[]; variants: Array<{ id: string; label: string }> }) {
  const [state, action, pending] = useActionState(uploadImageAction, null);
  return (
    <div className="space-y-6">
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 xl:grid-cols-6">
        {images.map((img) => (
          <li key={img.id} className="border border-line bg-paper p-2 text-xs">
            <div className="relative aspect-[4/5] bg-ivory-deep">
              <Image src={img.url} alt={img.altEn} fill sizes="160px" className="object-cover" />
            </div>
            <p className="mt-1 truncate" title={img.altEn}>{img.kind}{img.variantId ? ` · ${variants.find((v) => v.id === img.variantId)?.label ?? ""}` : ""}</p>
            <form action={updateImageAction} className="mt-1 flex items-center gap-1">
              <input type="hidden" name="imageId" value={img.id} />
              <input type="hidden" name="productId" value={productId} />
              <input name="position" type="number" defaultValue={img.position} className="w-14 border border-line-strong px-1 py-1" aria-label="Position" />
              <button name="intent" value="save" className="underline">Order</button>
              <button name="intent" value="delete" className="ml-auto text-danger underline">Delete</button>
            </form>
          </li>
        ))}
      </ul>

      <form action={action} className="grid gap-3 border border-dashed border-line-strong p-4 sm:grid-cols-2 lg:grid-cols-6">
        <input type="hidden" name="productId" value={productId} />
        <div className="lg:col-span-2">
          <label htmlFor="img-file" className={labelCls}>Image (JPEG, PNG or WebP · ≤ 8 MB)</label>
          <input id="img-file" name="file" type="file" accept="image/jpeg,image/png,image/webp" required className="text-sm" />
        </div>
        <div>
          <label htmlFor="img-kind" className={labelCls}>Type</label>
          <select id="img-kind" name="kind" className={inputCls}>
            <option value="GALLERY">Gallery</option><option value="DETAIL">Weave detail</option><option value="BORDER">Border</option>
            <option value="PALLU">Pallu</option><option value="TEXTURE">3D texture (hidden)</option>
          </select>
        </div>
        <div>
          <label htmlFor="img-variant" className={labelCls}>Variant (optional)</label>
          <select id="img-variant" name="variantId" className={inputCls}>
            <option value="">All colours</option>
            {variants.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
          </select>
        </div>
        <div><label htmlFor="img-pos" className={labelCls}>Position</label><input id="img-pos" name="position" type="number" defaultValue={images.length} className={inputCls} /></div>
        <div className="lg:col-span-3"><label htmlFor="img-alt-en" className={labelCls}>Alt text (EN)</label><input id="img-alt-en" name="altEn" required minLength={3} className={inputCls} placeholder="Describe what the photo shows" /></div>
        <div className="lg:col-span-3"><label htmlFor="img-alt-bn" className={labelCls}>Alt text (BN)</label><input id="img-alt-bn" name="altBn" required minLength={3} lang="bn" className={inputCls} /></div>
        <div className="flex items-center gap-3 lg:col-span-6">
          <button disabled={pending} className="btn-primary min-h-10 px-4">{pending ? "Uploading…" : "Upload"}</button>
          {state?.message ? <span role="status" className={state.ok ? "text-sm text-success" : "text-sm text-danger"}>{state.message}</span> : null}
          <span className="text-xs text-ink-soft">Uploads are validated and stripped of EXIF/GPS metadata.</span>
        </div>
      </form>
    </div>
  );
}
