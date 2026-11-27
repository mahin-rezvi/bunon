import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { CartPageClient } from "@/components/cart/CartPageClient";

export const metadata: Metadata = { title: "Cart", robots: { index: false } };

export default async function CartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  return (
    <div className="container-x py-10 lg:py-14">
      <h1 className="mb-8 font-display text-title">{dict.cart.title}</h1>
      <CartPageClient strings={dict.cart} />
    </div>
  );
}
