import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/types";
import { site } from "@/lib/site";

export function Footer({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const L = (p: string) => `/${locale}${p}`;
  const f = dict.footer;
  const cols = [
    {
      title: f.shop,
      links: [
        { label: dict.nav.allSarees, href: L("/sarees") },
        { label: dict.nav.newArrivals, href: L("/sarees?sort=newest") },
        { label: dict.nav.bridal, href: L("/category/bridal") },
        { label: dict.nav.collections, href: L("/collections") },
      ],
    },
    {
      title: f.help,
      links: [
        { label: dict.nav.trackOrder, href: L("/track") },
        { label: f.policies.delivery, href: L("/policies/delivery") },
        { label: f.policies.returns, href: L("/policies/returns") },
        { label: f.policies.payments, href: L("/policies/payments") },
        { label: dict.nav.guide, href: L("/guide") },
      ],
    },
    {
      title: f.company,
      links: [
        { label: dict.nav.ourStory, href: L("/our-story") },
        { label: dict.nav.journal, href: L("/journal") },
        { label: f.policies.privacy, href: L("/policies/privacy") },
        { label: f.policies.terms, href: L("/policies/terms") },
      ],
    },
  ];
  return (
    <footer className="mt-24 texture-weave-dark text-ivory/85">
      <div className="container-x grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)_1.2fr]">
        <div className="max-w-sm">
          <p className="font-display text-3xl tracking-[0.18em] text-ivory uppercase">{site.brand}</p>
          <p className="mt-4 text-sm leading-relaxed">{f.about}</p>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <p className="mb-4 text-xs tracking-[0.2em] text-gold uppercase">{c.title}</p>
            <ul className="space-y-2.5 text-sm">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-ivory hover:underline underline-offset-4">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div className="text-sm">
          <p className="mb-4 text-xs tracking-[0.2em] text-gold uppercase">{f.contact}</p>
          <address className="space-y-1.5 not-italic">
            <p>{site.contact.address[locale]}</p>
            <p>
              <a href={`tel:${site.contact.phone.replace(/[^\d+]/g, "")}`} className="hover:underline">
                {site.contact.phone}
              </a>
            </p>
            <p>
              <a href={`mailto:${site.contact.email}`} className="hover:underline">
                {site.contact.email}
              </a>
            </p>
            <p className="text-ivory/65">{site.contact.hours[locale]}</p>
          </address>
          <ul className="mt-5 flex gap-4">
            {site.social.map((s) => (
              <li key={s.name}>
                <a href={s.href} rel="noopener noreferrer" target="_blank" className="hover:text-ivory hover:underline">
                  {s.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-ivory/15">
        <div className="container-x flex flex-col gap-2 py-6 text-xs text-ivory/65 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {site.brand}. {f.rights}
          </p>
          <p>{f.payWith}</p>
        </div>
      </div>
    </footer>
  );
}
