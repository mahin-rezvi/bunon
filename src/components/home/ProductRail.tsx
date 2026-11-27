import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/types";
import type { ProductCardDTO } from "@/server/catalog/dto";
import { ProductCard } from "@/components/catalog/ProductCard";
import { SectionHeading } from "./SectionHeading";

export function ProductRail({
  id,
  title,
  eyebrow,
  products,
  locale,
  dict,
  link,
}: {
  id: string;
  title: string;
  eyebrow?: string;
  products: ProductCardDTO[];
  locale: Locale;
  dict: Dictionary;
  link?: { href: string; label: string };
}) {
  if (!products.length) return null;
  return (
    <section className="container-x cv-auto py-16 md:py-20" aria-labelledby={id}>
      <SectionHeading id={id} eyebrow={eyebrow} title={title} link={link} />
      <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:px-0">
        {products.map((p) => (
          <li key={p.id} className="w-[62%] shrink-0 snap-start sm:w-[40%] lg:w-auto">
            <ProductCard product={p} locale={locale} dict={dict} sizes="(min-width: 1024px) 22vw, (min-width: 640px) 40vw, 62vw" />
          </li>
        ))}
      </ul>
    </section>
  );
}
