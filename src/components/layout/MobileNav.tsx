"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Drawer } from "@/components/ui/Drawer";
import { IconMenu, IconSearch } from "@/components/ui/Icons";
import { LanguageSwitcher } from "./LanguageSwitcher";
import type { buildNav } from "./nav-data";

type Strings = { menu: string; close: string; search: string; placeholder: string; trackOrder: string; journal: string; guide: string; sarees: string };

export function MobileNav({ locale, nav, strings: s }: { locale: string; nav: ReturnType<typeof buildNav>; strings: Strings }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // Close when the route changes (state adjusted during render, not in an effect).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  return (
    <div className="lg:hidden">
      <button type="button" className="btn-ghost -ml-2 min-h-11 px-2" aria-label={s.menu} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <IconMenu className="size-6" />
      </button>
      <Drawer open={open} onClose={() => setOpen(false)} title={s.menu} closeLabel={s.close} side="left">
        <div className="space-y-8 px-5 py-6">
          <form action={`/${locale}/sarees`} method="get" role="search" className="relative">
            <label htmlFor="mobile-search" className="sr-only">
              {s.search}
            </label>
            <input id="mobile-search" name="q" type="search" placeholder={s.placeholder} className="field pr-12" />
            <button type="submit" aria-label={s.search} className="absolute top-0 right-0 grid size-12 place-items-center">
              <IconSearch />
            </button>
          </form>

          <ul className="space-y-1">
            <li>
              <Link href={nav.allSarees.href} className="block py-2 font-display text-2xl">
                {nav.allSarees.label}
              </Link>
            </li>
            {nav.primary.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="block py-2 font-display text-2xl">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>

          {nav.sareeGroups.map((g) => (
            <details key={g.title} className="group border-t border-line pt-4">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between eyebrow">
                {g.title}
                <span aria-hidden className="text-lg transition-transform group-open:rotate-45">+</span>
              </summary>
              <ul className="mt-2 grid grid-cols-2 gap-x-4">
                {g.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="block py-2.5 text-[0.95rem]">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}

          <div className="space-y-3 border-t border-line pt-6 text-sm">
            <Link href={`/${locale}/track`} className="block py-1.5">
              {s.trackOrder}
            </Link>
            <Link href={`/${locale}/journal`} className="block py-1.5">
              {s.journal}
            </Link>
            <Link href={`/${locale}/guide`} className="block py-1.5">
              {s.guide}
            </Link>
            <LanguageSwitcher locale={locale} label={locale === "bn" ? "English" : "বাংলা"} className="-ml-3" />
          </div>
        </div>
      </Drawer>
    </div>
  );
}
