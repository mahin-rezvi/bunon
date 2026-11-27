import Image from "next/image";
import Link from "next/link";
import type { ProductCardDTO } from "@/server/catalog/dto";
import type { Dictionary } from "@/i18n/dictionaries/types";
import { FABRICS, WEAVES, optionLabel } from "@/lib/catalog-options";
import { Price } from "@/components/ui/Price";
import { WishlistButton } from "./WishlistButton";
import { QuickAddButton } from "./QuickAddButton";

export function ProductCard({
  product: p,
  locale,
  dict,
  priority = false,
  sizes = "(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw",
}: {
  product: ProductCardDTO;
  locale: string;
  dict: Dictionary;
  priority?: boolean;
  sizes?: string;
}) {
  const href = `/${locale}/product/${p.slug}`;
  const meta = [optionLabel(WEAVES, p.weave, locale), optionLabel(FABRICS, p.fabric, locale)].filter((v, i, a) => v && a.indexOf(v) === i).join(" · ");
  return (
    <article className="group relative flex flex-col">
      <div className="card-media relative aspect-[4/5] overflow-hidden bg-ivory-deep">
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0">
          {p.image ? (
            <Image
              src={p.image.url}
              alt=""
              fill
              sizes={sizes}
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : "auto"}
              quality={75}
              className="object-cover"
            />
          ) : null}
          {p.hoverImage ? (
            <Image src={p.hoverImage.url} alt="" fill sizes={sizes} quality={60} loading="lazy" className="hover-swap object-cover opacity-0" />
          ) : null}
        </Link>
        <div className="pointer-events-none absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {!p.inStock ? <span className="bg-ink/85 px-2 py-1 text-[0.7rem] tracking-wide text-ivory uppercase">{dict.product.outOfStock}</span> : null}
          {p.inStock && p.compareAtMinor ? (
            <span className="bg-burgundy px-2 py-1 text-[0.7rem] tracking-wide text-ivory uppercase">
              {dict.product.sale.replace("{percent}", String(Math.floor(((p.compareAtMinor - p.priceMinor) * 100) / p.compareAtMinor)))}
            </span>
          ) : null}
        </div>
        <WishlistButton
          productId={p.id}
          productName={p.name}
          labels={{ add: dict.product.addToWishlist, remove: dict.product.removeFromWishlist }}
          className="absolute top-2 right-2 z-10 bg-paper/85 hover:bg-paper"
        />
        {p.quickAddVariantId ? (
          <div className="absolute inset-x-3 bottom-3 z-10 translate-y-2 opacity-0 transition-all duration-300 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 max-md:hidden">
            <QuickAddButton variantId={p.quickAddVariantId} label={dict.product.addToCart} addedLabel={dict.product.added} productName={p.name} />
          </div>
        ) : null}
      </div>
      <div className="mt-3 flex flex-1 flex-col gap-1">
        <p className="text-xs tracking-wide text-ink-soft">{meta}</p>
        <h3 className="font-medium leading-snug">
          <Link href={href} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-burgundy">
            {p.name}
          </Link>
        </h3>
        <Price priceMinor={p.priceMinor} compareAtMinor={p.compareAtMinor} locale={locale} size="sm" />
        {p.colors.length > 1 ? (
          <ul className="mt-1 flex gap-1.5" aria-label={`${p.colors.length} ${dict.product.color}`}>
            {p.colors.map((c) => (
              <li key={c.hex + c.name} title={c.name} className="size-3.5 rounded-full border border-line-strong" style={{ background: c.hex }}>
                <span className="sr-only">{c.name}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  );
}
