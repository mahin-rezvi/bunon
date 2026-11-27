import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Cormorant_Garamond, Inter, Noto_Sans_Bengali } from "next/font/google";
import "../globals.css";
import { htmlLang, isLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { site } from "@/lib/site";
import { getCategories } from "@/server/catalog/queries";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

// Only the weights actually used, subset per script. Bangla is not preloaded on every
// page; the browser fetches it on demand via unicode-range when Bangla text renders.
const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["500"], variable: "--font-cormorant", display: "swap" });
const sans = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const bengali = Noto_Sans_Bengali({ subsets: ["bengali"], variable: "--font-bengali", display: "swap", preload: false });

export const revalidate = 300;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: "#541C30",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = getDictionary(locale);
  return {
    metadataBase: new URL(site.url),
    title: { default: `${site.brand} — ${dict.meta.tagline}`, template: `%s · ${site.brand}` },
    description: dict.meta.description,
    applicationName: site.brand,
    alternates: { canonical: `/${locale}`, languages: { en: "/en", bn: "/bn", "x-default": "/en" } },
    openGraph: {
      type: "website",
      siteName: site.brand,
      locale: locale === "bn" ? "bn_BD" : "en_BD",
      images: [{ url: "/demo/og-default.webp", width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image" },
    robots: site.demoMode ? { index: false, follow: false } : undefined,
  };
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const categories = await getCategories();

  return (
    <html lang={htmlLang[locale]} className={`${display.variable} ${sans.variable} ${bengali.variable}`}>
      <body className="min-h-dvh">
        <a href="#main" className="sr-only z-50 bg-burgundy px-4 py-3 text-ivory focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
          {dict.common.skipToContent}
        </a>
        <StoreProvider
          locale={locale}
          strings={{ ...dict.cart, close: dict.common.close }}
        >
          {site.demoMode ? (
            <p className="bg-ink px-4 py-1.5 text-center text-xs text-ivory/85">{dict.common.demoNotice}</p>
          ) : null}
          <p className="texture-weave-dark px-4 py-2 text-center text-xs tracking-wide text-ivory">{dict.announcement.text}</p>
          <Header locale={locale} dict={dict} categories={categories} />
          <main id="main">{children}</main>
          <Footer locale={locale} dict={dict} />
        </StoreProvider>
      </body>
    </html>
  );
}
