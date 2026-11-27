import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/types";
import { IconCash, IconReturn, IconShield, IconTruck } from "@/components/ui/Icons";

export function ConfidenceStrip({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const c = dict.confidence;
  const items = [
    { icon: IconCash, title: c.codTitle, body: c.codBody, href: `/${locale}/policies/payments` },
    { icon: IconTruck, title: c.deliveryTitle, body: c.deliveryBody, href: `/${locale}/policies/delivery` },
    { icon: IconReturn, title: c.returnsTitle, body: c.returnsBody, href: `/${locale}/policies/returns` },
    { icon: IconShield, title: c.secureTitle, body: c.secureBody, href: `/${locale}/policies/payments` },
  ];
  return (
    <section className="cv-auto border-y border-line bg-paper" aria-labelledby="confidence-title">
      <div className="container-x py-14">
        <h2 id="confidence-title" className="sr-only">{dict.home.confidenceTitle}</h2>
        <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(({ icon: Icon, ...it }) => (
            <li key={it.title} className="flex gap-4">
              <Icon className="size-7 shrink-0 text-burgundy" />
              <div>
                <h3 className="font-medium">
                  <Link href={it.href} className="hover:underline underline-offset-4">{it.title}</Link>
                </h3>
                <p className="mt-1 text-sm text-ink-soft">{it.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
