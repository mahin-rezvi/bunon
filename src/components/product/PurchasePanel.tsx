"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/components/providers/StoreProvider";
import { Price } from "@/components/ui/Price";
import { IconCheck, IconMinus, IconPlus } from "@/components/ui/Icons";
import { WishlistButton } from "@/components/catalog/WishlistButton";
import { formatBDT } from "@/lib/money";
import { cn } from "@/lib/cn";
import { t } from "@/i18n/format";
import { useVariant } from "./VariantContext";

type Strings = {
  color: string; quantity: string; addToCart: string; adding: string; added: string; buyNow: string;
  inStock: string; lowStock: string; outOfStock: string; sale: string; addToWishlist: string; removeFromWishlist: string;
  decrease: string; increase: string; unavailable: string; stockAdjusted: string;
};

export function PurchasePanel({ productId, productName, strings: s }: { productId: string; productName: string; strings: Strings }) {
  const { variants, selected, select } = useVariant();
  const { addToCart, locale } = useStore();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [state, setState] = useState<"idle" | "adding" | "added">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [showSticky, setShowSticky] = useState(false);
  const buttonRef = useRef<HTMLDivElement>(null);

  const maxQty = Math.max(1, Math.min(selected.stock, 10));
  const soldOut = selected.stock <= 0;

  const [lastVariant, setLastVariant] = useState(selected.id);
  if (selected.id !== lastVariant) {
    setLastVariant(selected.id);
    setQty(1);
  }

  // Sticky mobile bar appears only once the main button has scrolled out of view.
  useEffect(() => {
    const el = buttonRef.current;
    if (!el) return;
    // The root is extended far below the viewport, so the only boundary that matters is the
    // top edge: "intersecting" = the button is on screen or still below. This also catches fast
    // flings that jump the button from below the fold to above the viewport in one frame.
    const io = new IntersectionObserver(([entry]) => setShowSticky(!entry!.isIntersecting), { rootMargin: "0px 0px 100000px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const add = async (thenCheckout = false) => {
    if (soldOut) return;
    setState("adding");
    setMessage(null);
    const res = await addToCart(selected.id, qty, { openDrawer: !thenCheckout });
    if (!res.ok) {
      setState("idle");
      setMessage(s.unavailable);
      return;
    }
    if (res.adjustedTo) setMessage(t(s.stockAdjusted, { count: res.adjustedTo }));
    if (thenCheckout) {
      router.push(`/${locale}/checkout`);
      return;
    }
    setState("added");
    setTimeout(() => setState("idle"), 2000);
  };

  const stockLabel = soldOut
    ? s.outOfStock
    : selected.stock <= selected.lowStockThreshold
      ? t(s.lowStock, { count: selected.stock })
      : s.inStock;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Price priceMinor={selected.priceMinor} compareAtMinor={selected.compareAtMinor} locale={locale} size="lg" saleLabel={s.sale} />
        <WishlistButton
          productId={productId}
          productName={productName}
          labels={{ add: s.addToWishlist, remove: s.removeFromWishlist }}
          className="border border-line-strong hover:border-burgundy"
        />
      </div>

      {variants.length > 1 ? (
        <fieldset>
          <legend className="mb-3 text-sm">
            {s.color}: <span className="font-medium">{selected.colorName}</span>
          </legend>
          <div className="flex flex-wrap gap-3">
            {variants.map((v) => (
              <label key={v.id} className="relative cursor-pointer" title={v.colorName}>
                <input
                  type="radio"
                  name="variant"
                  value={v.id}
                  checked={v.id === selected.id}
                  onChange={() => select(v.id)}
                  className="peer sr-only"
                />
                <span
                  className={cn(
                    "block size-11 rounded-full border border-line-strong ring-offset-2 ring-offset-ivory peer-checked:ring-2 peer-checked:ring-burgundy peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-burgundy",
                    v.stock <= 0 && "opacity-40",
                  )}
                  style={{ background: v.colorHex }}
                />
                {v.stock <= 0 ? <span aria-hidden className="absolute inset-0 m-auto h-px w-9 rotate-45 bg-ink" /> : null}
                <span className="sr-only">
                  {v.colorName}
                  {v.stock <= 0 ? ` — ${s.outOfStock}` : ""}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <p className={cn("flex items-center gap-2 text-sm", soldOut ? "text-danger" : "text-sage-text")}>
        <span className={cn("size-2 rounded-full", soldOut ? "bg-danger" : "bg-sage")} aria-hidden />
        {stockLabel}
      </p>

      <div ref={buttonRef} className="flex flex-wrap gap-3">
        <div className="inline-flex items-center border border-line-strong" role="group" aria-label={s.quantity}>
          <button type="button" className="grid size-12 place-items-center hover:bg-ink/5 disabled:opacity-40" aria-label={s.decrease} disabled={qty <= 1 || soldOut} onClick={() => setQty((q) => Math.max(1, q - 1))}>
            <IconMinus className="size-4" />
          </button>
          <output className="w-10 text-center tabular-nums" aria-live="polite">{qty}</output>
          <button type="button" className="grid size-12 place-items-center hover:bg-ink/5 disabled:opacity-40" aria-label={s.increase} disabled={qty >= maxQty || soldOut} onClick={() => setQty((q) => Math.min(maxQty, q + 1))}>
            <IconPlus className="size-4" />
          </button>
        </div>
        <button type="button" onClick={() => add(false)} disabled={soldOut || state === "adding"} className="btn-primary flex-1 min-w-48">
          {state === "added" ? <IconCheck className="size-4" /> : null}
          {soldOut ? s.outOfStock : state === "adding" ? s.adding : state === "added" ? s.added : s.addToCart}
        </button>
        <button type="button" onClick={() => add(true)} disabled={soldOut || state === "adding"} className="btn-secondary w-full">
          {s.buyNow}
        </button>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-burgundy">{message}</p>

      {/* Sticky, unobtrusive mobile purchase bar */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 py-3 shadow-[0_-12px_30px_-20px_rgb(40_34_31/0.4)] backdrop-blur-sm transition-transform duration-300 lg:hidden",
          showSticky ? "translate-y-0" : "translate-y-full",
        )}
        aria-hidden={!showSticky}
        inert={!showSticky}
        data-sticky-buy
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm">{productName}</p>
            <p className="text-sm font-medium tabular-nums">{formatBDT(selected.priceMinor, locale)}</p>
          </div>
          <button type="button" onClick={() => add(false)} disabled={soldOut || state === "adding"} className="btn-primary min-h-11 px-5">
            {soldOut ? s.outOfStock : state === "added" ? s.added : s.addToCart}
          </button>
        </div>
      </div>
    </div>
  );
}
