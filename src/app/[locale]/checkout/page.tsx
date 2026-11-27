import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { db } from "@/lib/db";
import { DIVISIONS } from "@/lib/bd-geo";
import { getCurrentUser } from "@/server/auth/session";
import { getCart } from "@/server/cart/service";
import { availableMethods } from "@/server/payments/registry";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const [user, cart] = await Promise.all([getCurrentUser(), getCart(locale)]);

  if (!cart.lines.some((l) => l.available)) {
    return (
      <div className="container-x py-24 text-center">
        <h1 className="font-display text-title">{dict.checkout.title}</h1>
        <p className="mt-4 text-ink-soft">{dict.cart.empty}</p>
        <Link href={`/${locale}/sarees`} className="btn-primary mt-8">{dict.cart.emptyCta}</Link>
      </div>
    );
  }

  const addresses = user ? await db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] }) : [];
  await db.analyticsEvent.create({ data: { name: "begin_checkout", valueMinor: cart.subtotalMinor } }).catch(() => undefined);

  return (
    <div className="container-x py-8 lg:py-12">
      <h1 className="font-display text-title">{dict.checkout.title}</h1>
      {!user ? (
        <p className="mt-2 text-sm text-ink-soft">
          {dict.checkout.guestNote} {dict.checkout.signInPrompt}{" "}
          <Link href={`/${locale}/login?next=/${locale}/checkout`} className="link-underline text-ink">{dict.nav.signIn}</Link>
        </p>
      ) : null}
      <CheckoutForm
        locale={locale}
        dict={{ checkout: dict.checkout, validation: dict.validation, cart: dict.cart }}
        cart={cart}
        methods={availableMethods()}
        divisions={DIVISIONS}
        user={user ? { name: user.name, email: user.email, phone: user.phone } : null}
        addresses={addresses.map((a) => ({
          id: a.id, label: a.label, fullName: a.fullName, phone: a.phone, division: a.division, district: a.district,
          upazila: a.upazila, line1: a.line1, line2: a.line2 ?? "", postcode: a.postcode ?? "",
        }))}
      />
    </div>
  );
}
