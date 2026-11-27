"use client";

import Link from "next/link";
import { useStore } from "@/components/providers/StoreProvider";
import { formatBDT } from "@/lib/money";
import { CartLines } from "./CartLines";

type Strings = {
  empty: string; emptyCta: string; subtotal: string; checkout: string; continueShopping: string; shippingNote: string;
  remove: string; decrease: string; increase: string; unavailable: string; loading?: string;
};

export function CartPageClient({ strings: s }: { strings: Strings }) {
  const { cart, ready, locale } = useStore();
  if (!ready) return <div className="h-40 animate-pulse bg-ivory-deep" aria-busy="true" />;
  if (!cart.lines.length) {
    return (
      <div className="border border-dashed border-line-strong p-12 text-center">
        <p className="text-ink-soft">{s.empty}</p>
        <Link href={`/${locale}/sarees`} className="btn-primary mt-6">{s.emptyCta}</Link>
      </div>
    );
  }
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem] lg:gap-16">
      <div className="border-y border-line">
        <CartLines strings={s} />
      </div>
      <aside className="card-surface h-fit p-6 lg:sticky lg:top-28">
        <div className="flex items-baseline justify-between">
          <span>{s.subtotal}</span>
          <span className="text-xl font-medium tabular-nums">{formatBDT(cart.subtotalMinor, locale)}</span>
        </div>
        <p className="mt-2 text-xs text-ink-soft">{s.shippingNote}</p>
        <Link href={`/${locale}/checkout`} className="btn-primary mt-6 w-full">{s.checkout}</Link>
        <Link href={`/${locale}/sarees`} className="btn-ghost mt-2 w-full text-sm">{s.continueShopping}</Link>
      </aside>
    </div>
  );
}
