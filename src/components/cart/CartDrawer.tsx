"use client";

import Image from "next/image";
import Link from "next/link";
import { Drawer } from "@/components/ui/Drawer";
import { useStore } from "@/components/providers/StoreProvider";
import { CartLines } from "./CartLines";
import { formatBDT } from "@/lib/money";
import { t } from "@/i18n/format";

export type CartDrawerStrings = {
  title: string;
  empty: string;
  emptyCta: string;
  subtotal: string;
  checkout: string;
  viewCart: string;
  continueShopping: string;
  remove: string;
  decrease: string;
  increase: string;
  unavailable: string;
  shippingNote: string;
  itemCount: string;
  close: string;
};

export function CartDrawer({ strings: s }: { strings: CartDrawerStrings }) {
  const { cart, cartOpen, closeCart, locale } = useStore();
  const hasItems = cart.lines.length > 0;

  return (
    <Drawer
      open={cartOpen}
      onClose={closeCart}
      title={`${s.title}${cart.count ? ` (${cart.count})` : ""}`}
      closeLabel={s.close}
      footer={
        hasItems ? (
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-ink-soft">{s.subtotal}</span>
              <span className="text-lg font-medium tabular-nums">{formatBDT(cart.subtotalMinor, locale)}</span>
            </div>
            <p className="text-xs text-ink-soft">{s.shippingNote}</p>
            <Link href={`/${locale}/checkout`} onClick={closeCart} className="btn-primary w-full">
              {s.checkout}
            </Link>
            <Link href={`/${locale}/cart`} onClick={closeCart} className="btn-ghost w-full text-sm underline-offset-4 hover:underline">
              {s.viewCart}
            </Link>
          </div>
        ) : null
      }
    >
      {hasItems ? (
        <CartLines compact strings={s} />
      ) : (
        <div className="flex flex-col items-center gap-6 px-6 py-16 text-center">
          <Image src="/demo/categories/jamdani.webp" alt="" width={160} height={200} className="opacity-80" />
          <p className="text-ink-soft">{s.empty}</p>
          <Link href={`/${locale}/sarees`} onClick={closeCart} className="btn-secondary">
            {s.emptyCta}
          </Link>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {t(s.itemCount, { count: cart.count })}
      </p>
    </Drawer>
  );
}
