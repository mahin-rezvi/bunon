import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { TrackForm } from "@/components/account/TrackForm";

export const metadata: Metadata = { title: "Track order" };

export default async function TrackPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ number?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const { number } = await searchParams;
  return (
    <div className="container-x flex justify-center py-16">
      <div className="w-full max-w-xl">
        <h1 className="font-display text-title">{dict.track.title}</h1>
        <p className="mt-2 mb-8 text-ink-soft">{dict.track.body}</p>
        <TrackForm
          locale={locale}
          defaultNumber={number}
          s={{ ...dict.track, phone: dict.checkout.phone, phoneHint: dict.checkout.phoneHint, status: dict.order.status, eta: dict.checkout.eta }}
          statuses={dict.order.statuses}
          v={{ ...dict.validation, notFound: dict.track.notFound }}
        />
      </div>
    </div>
  );
}
