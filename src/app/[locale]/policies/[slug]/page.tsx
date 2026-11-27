import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { POLICIES } from "@/content/pages";
import { RichText } from "@/components/ui/RichText";
import { getShippingZones } from "@/server/catalog/queries";
import { formatBDT } from "@/lib/money";
import { localDigits } from "@/i18n/format";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";

export const revalidate = 300;
export function generateStaticParams() {
  return locales.flatMap((locale) => Object.keys(POLICIES).map((slug) => ({ locale, slug })));
}

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = POLICIES[slug];
  if (!p || !isLocale(locale)) return {};
  return { title: locale === "bn" ? p.titleBn : p.titleEn, alternates: { canonical: `/${locale}/policies/${slug}` } };
}

export default async function PolicyPage({ params }: Props) {
  const { locale, slug } = await params;
  const p = POLICIES[slug];
  if (!isLocale(locale) || !p) notFound();
  const dict = getDictionary(locale);
  const bn = locale === "bn";
  const zones = slug === "delivery" ? await getShippingZones() : [];

  return (
    <article className="container-x max-w-3xl py-12">
      <Breadcrumbs locale={locale} items={[{ label: dict.common.home, href: `/${locale}` }, { label: bn ? p.titleBn : p.titleEn }]} />
      <h1 className="mt-4 mb-8 font-display text-title">{bn ? p.titleBn : p.titleEn}</h1>
      <RichText text={bn ? p.bodyBn : p.bodyEn} />
      {zones.length ? (
        <table className="mt-8 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-line-strong text-left">
              <th scope="col" className="py-2">{bn ? "জোন" : "Zone"}</th>
              <th scope="col" className="py-2">{dict.checkout.shipping}</th>
              <th scope="col" className="py-2">{bn ? "সময়" : "Time"}</th>
            </tr>
          </thead>
          <tbody>
            {zones.map((z) => (
              <tr key={z.code} className="border-b border-line">
                <td className="py-3">{bn ? z.nameBn : z.nameEn}</td>
                <td className="py-3 tabular-nums">
                  {formatBDT(z.feeMinor, locale)}
                  {z.freeOverMinor ? <span className="block text-xs text-ink-soft">{dict.checkout.free} ≥ {formatBDT(z.freeOverMinor, locale)}</span> : null}
                </td>
                <td className="py-3">{localDigits(z.etaMinDays, locale)}–{localDigits(z.etaMaxDays, locale)} {bn ? "দিন" : "days"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </article>
  );
}
