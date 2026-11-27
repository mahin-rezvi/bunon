import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getViewableOrder, resolveAccessToken } from "@/server/orders/access";
import { OrderDetail } from "@/components/account/OrderDetail";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Order", robots: { index: false } };

type Props = { params: Promise<{ locale: string; number: string }>; searchParams: Promise<{ t?: string }> };

export default async function OrderPage({ params, searchParams }: Props) {
  const { locale, number } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const token = await resolveAccessToken(number, (await searchParams).t ?? null);
  const order = await getViewableOrder(number, token);

  if (!order) {
    // Don't reveal whether the order exists; point to the phone-based tracker.
    return (
      <div className="container-x py-24 text-center">
        <h1 className="font-display text-title">{dict.track.title}</h1>
        <p className="mt-3 text-ink-soft">{dict.track.body}</p>
        <Link href={`/${locale}/track?number=${encodeURIComponent(number)}`} className="btn-primary mt-8">{dict.track.submit}</Link>
      </div>
    );
  }

  return (
    <div className="container-x py-10 lg:py-14">
      <OrderDetail order={order} locale={locale} dict={dict} accessToken={token} showThanks />
    </div>
  );
}
