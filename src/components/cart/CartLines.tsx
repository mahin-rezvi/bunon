"use client";

import Image from "next/image";
import Link from "next/link";
import { useStore } from "@/components/providers/StoreProvider";
import { IconMinus, IconPlus } from "@/components/ui/Icons";
import { formatBDT } from "@/lib/money";
import { cn } from "@/lib/cn";

type Strings = { remove: string; decrease: string; increase: string; unavailable: string };

export function CartLines({ strings: s, compact = false }: { strings: Strings; compact?: boolean }) {
  const { cart, setQuantity, locale, closeCart } = useStore();
  return (
    <ul className={cn("divide-y divide-line", compact ? "px-5" : "")}>
      {cart.lines.map((line) => (
        <li key={line.variantId} className="flex gap-4 py-5">
          <Link
            href={`/${locale}/product/${line.productSlug}`}
            onClick={closeCart}
            className="relative block aspect-[4/5] w-20 shrink-0 overflow-hidden bg-ivory-deep sm:w-24"
          >
            {line.imageUrl ? <Image src={line.imageUrl} alt={line.imageAlt} fill sizes="96px" className="object-cover" /> : null}
          </Link>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link href={`/${locale}/product/${line.productSlug}`} onClick={closeCart} className="line-clamp-2 font-medium hover:underline">
                  {line.name}
                </Link>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-soft">
                  <span className="inline-block size-3 rounded-full border border-line-strong" style={{ background: line.colorHex }} aria-hidden />
                  {line.colorName}
                </p>
              </div>
              <span className="shrink-0 tabular-nums">{formatBDT(line.available ? line.lineTotalMinor : line.unitPriceMinor * line.quantity, locale)}</span>
            </div>

            {line.available ? (
              <div className="mt-auto flex items-center justify-between pt-3">
                <div className="inline-flex items-center border border-line-strong">
                  <button
                    type="button"
                    className="grid size-11 place-items-center hover:bg-ink/5 disabled:opacity-40"
                    aria-label={`${s.decrease}: ${line.name}`}
                    onClick={() => setQuantity(line.variantId, line.quantity - 1)}
                  >
                    <IconMinus className="size-4" />
                  </button>
                  <span className="w-8 text-center tabular-nums" aria-live="polite">
                    {line.quantity}
                  </span>
                  <button
                    type="button"
                    className="grid size-11 place-items-center hover:bg-ink/5 disabled:opacity-40"
                    aria-label={`${s.increase}: ${line.name}`}
                    disabled={line.quantity >= Math.min(line.stock, 10)}
                    onClick={() => setQuantity(line.variantId, line.quantity + 1)}
                  >
                    <IconPlus className="size-4" />
                  </button>
                </div>
                <button type="button" className="min-h-11 text-sm text-ink-soft underline underline-offset-4 hover:text-burgundy" onClick={() => setQuantity(line.variantId, 0)}>
                  {s.remove}
                </button>
              </div>
            ) : (
              <div className="mt-auto flex items-center justify-between pt-3">
                <span className="text-sm text-danger">{s.unavailable}</span>
                <button type="button" className="min-h-11 text-sm underline underline-offset-4" onClick={() => setQuantity(line.variantId, 0)}>
                  {s.remove}
                </button>
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
