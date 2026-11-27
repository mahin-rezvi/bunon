import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { db } from "@/lib/db";
import { formatBDT } from "@/lib/money";
import { formatDate } from "@/i18n/format";
import { requireUser } from "@/server/auth/session";

export default async function AccountOrdersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const user = await requireUser(`/${locale}/account`);
  const dict = getDictionary(locale);
  const orders = await db.order.findMany({
    where: { userId: user.id },
    orderBy: { placedAt: "desc" },
    take: 50,
    select: { number: true, placedAt: true, status: true, totalMinor: true, _count: { select: { items: true } } },
  });

  return (
    <section aria-labelledby="orders-title">
      <h2 id="orders-title" className="mb-6 font-display text-2xl">{dict.account.orders}</h2>
      {orders.length ? (
        <ul className="divide-y divide-line border-y border-line">
          {orders.map((o) => (
            <li key={o.number}>
              <Link href={`/${locale}/account/orders/${o.number}`} className="flex flex-wrap items-center justify-between gap-3 py-4 hover:bg-paper">
                <span>
                  <span className="block font-medium">{o.number}</span>
                  <span className="text-sm text-ink-soft">{formatDate(o.placedAt, locale)}</span>
                </span>
                <span className="rounded-full border border-line-strong px-3 py-1 text-xs">{dict.order.statuses[o.status]}</span>
                <span className="tabular-nums">{formatBDT(o.totalMinor, locale)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="border border-dashed border-line-strong p-10 text-center">
          <p className="text-ink-soft">{dict.account.noOrders}</p>
          <Link href={`/${locale}/sarees`} className="btn-primary mt-6">{dict.cart.emptyCta}</Link>
        </div>
      )}
    </section>
  );
}
