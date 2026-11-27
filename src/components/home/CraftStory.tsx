import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/types";

export function CraftStory({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  return (
    <section id="craft" className="cv-auto container-x py-16 md:py-28" aria-labelledby="craft-title">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <p className="eyebrow mb-3">{dict.nav.ourStory}</p>
          <h2 id="craft-title" className="font-display text-title text-balance">{dict.home.craftTitle}</h2>
          <p className="mt-5 max-w-prose text-ink-soft">{dict.home.craftBody}</p>
          <div className="relative mt-8 aspect-square max-w-sm overflow-hidden">
            <Image src="/demo/products/ruposhi-jamdani-ivory-gold/detail.webp" alt="" fill sizes="(min-width: 1024px) 24rem, 90vw" quality={65} className="object-cover" />
          </div>
          <p className="mt-4 text-xs text-ink-soft">{dict.home.craftNote}</p>
        </div>
        <ol className="space-y-px">
          {dict.home.craftPoints.map((pt, i) => (
            <li key={pt.title} className="reveal border-t border-line py-8">
              <div className="flex gap-6">
                <span className="font-display text-4xl text-gold-text tabular-nums" aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="font-display text-2xl">{pt.title}</h3>
                  <p className="mt-2 max-w-prose text-ink-soft">{pt.body}</p>
                </div>
              </div>
            </li>
          ))}
          <li className="border-t border-line pt-8">
            <Link href={`/${locale}/journal/understanding-tangail-weaving`} className="link-underline text-sm">
              {dict.journal.readMore}: {locale === "bn" ? "টাঙ্গাইলের বুনন বোঝা" : "Understanding Tangail weaving"}
            </Link>
          </li>
        </ol>
      </div>
    </section>
  );
}
