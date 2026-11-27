import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { db } from "@/lib/db";
import { requireUser } from "@/server/auth/session";
import { cardSelect, toCard } from "@/server/catalog/dto";
import { ProductCard } from "@/components/catalog/ProductCard";

export default async function WishlistPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const user = await requireUser(`/${locale}/account/wishlist`);
  const dict = getDictionary(locale);
  const items = await db.wishlistItem.findMany({
    where: { userId: user.id, product: { status: "PUBLISHED" } },
    orderBy: { createdAt: "desc" },
    select: { product: { select: cardSelect(locale) } },
  });
  return (
    <section aria-labelledby="wl-title">
      <h2 id="wl-title" className="mb-6 font-display text-2xl">{dict.account.wishlist}</h2>
      {items.length ? (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3">
          {items.map((i) => (
            <li key={i.product.id}>
              <ProductCard product={toCard(i.product, locale)} locale={locale} dict={dict} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="border border-dashed border-line-strong p-10 text-center text-ink-soft">{dict.account.wishlistEmpty}</p>
      )}
    </section>
  );
}
