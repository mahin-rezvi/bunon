import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/types";
import { site } from "@/lib/site";
import { IconSearch } from "@/components/ui/Icons";
import { DesktopNav } from "./DesktopNav";
import { MobileNav } from "./MobileNav";
import { HeaderActions } from "./HeaderActions";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { buildNav } from "./nav-data";

export function Header({
  locale,
  dict,
  categories,
}: {
  locale: Locale;
  dict: Dictionary;
  categories: Array<{ slug: string; nameEn: string; nameBn: string }>;
}) {
  const nav = buildNav(locale, dict, categories);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ivory/95 supports-[backdrop-filter]:bg-ivory/88 supports-[backdrop-filter]:backdrop-blur-sm">
      <div className="container-x flex h-16 items-center gap-2 lg:h-20 lg:gap-6">
        <MobileNav
          locale={locale}
          nav={nav}
          strings={{ menu: dict.nav.menu, close: dict.common.close, search: dict.nav.search, placeholder: dict.nav.searchPlaceholder, trackOrder: dict.nav.trackOrder, journal: dict.nav.journal, guide: dict.nav.guide, sarees: dict.nav.sarees }}
        />

        <Link
          href={`/${locale}`}
          className="font-display text-2xl tracking-[0.18em] text-burgundy uppercase max-lg:absolute max-lg:left-1/2 max-lg:-translate-x-1/2 lg:text-[1.7rem]"
          aria-label={`${site.brand} — ${dict.common.home}`}
        >
          {site.brand}
        </Link>

        <DesktopNav label={dict.nav.sarees} nav={nav} />

        <div className="ml-auto flex items-center gap-1">
          <form action={`/${locale}/sarees`} method="get" role="search" className="relative hidden xl:block">
            <label htmlFor="header-search" className="sr-only">
              {dict.nav.search}
            </label>
            <input
              id="header-search"
              name="q"
              type="search"
              placeholder={dict.nav.searchPlaceholder}
              className="h-10 w-64 rounded-full border border-line-strong bg-paper pr-10 pl-4 text-sm placeholder:text-ink-soft/70 focus:border-burgundy focus:outline-none"
            />
            <button type="submit" className="absolute top-0 right-0 grid size-10 place-items-center text-ink-soft" aria-label={dict.nav.search}>
              <IconSearch className="size-4" />
            </button>
          </form>
          <Link href={`/${locale}/sarees#search`} className="btn-ghost min-h-11 px-2.5 xl:hidden" aria-label={dict.nav.search}>
            <IconSearch />
          </Link>
          <LanguageSwitcher locale={locale} label={dict.common.switchTo} className="hidden md:inline-flex" />
          <HeaderActions
            locale={locale}
            strings={{ account: dict.nav.account, signIn: dict.nav.signIn, wishlist: dict.nav.wishlist, cart: dict.nav.cart }}
          />
        </div>
      </div>
    </header>
  );
}
