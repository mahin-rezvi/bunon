import "server-only";
import { db } from "@/lib/db";

const DAY = 86_400_000;
/** Orders that represent real revenue (excludes unpaid, cancelled and refunded). */
const REVENUE_STATUSES = ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] as const;

export async function dashboardStats(days = 30) {
  const since = new Date(Date.now() - days * DAY);
  const [revenue, orderCount, checkouts, placed, lowStock, pendingReviews, openRequests, abandoned, recent, bestsellers, daily] =
    await Promise.all([
      db.order.aggregate({ where: { placedAt: { gte: since }, status: { in: [...REVENUE_STATUSES] } }, _sum: { totalMinor: true }, _count: true }),
      db.order.count({ where: { placedAt: { gte: since } } }),
      db.analyticsEvent.count({ where: { name: "begin_checkout", createdAt: { gte: since } } }),
      db.analyticsEvent.count({ where: { name: "order_placed", createdAt: { gte: since } } }),
      db.productVariant.findMany({
        where: { isActive: true, product: { status: "PUBLISHED" } },
        select: { id: true, sku: true, stock: true, lowStockThreshold: true, colorNameEn: true, product: { select: { id: true, translations: { where: { locale: "en" }, select: { name: true } } } } },
        orderBy: { stock: "asc" },
        take: 50,
      }),
      db.review.count({ where: { status: "PENDING" } }),
      db.orderRequest.count({ where: { status: "OPEN" } }),
      // Abandoned = carts with items, idle for > 24h (measured from our own data, no tracking).
      db.cart.count({ where: { items: { some: {} }, updatedAt: { lt: new Date(Date.now() - DAY), gte: since } } }),
      db.order.findMany({ orderBy: { placedAt: "desc" }, take: 8, select: { id: true, number: true, customerName: true, totalMinor: true, status: true, paymentMethod: true, placedAt: true } }),
      db.orderItem.groupBy({
        by: ["productId", "nameEn"],
        where: { order: { placedAt: { gte: since }, status: { in: [...REVENUE_STATUSES] } } },
        _sum: { quantity: true, lineTotalMinor: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5,
      }),
      db.$queryRaw<Array<{ day: Date; total: bigint; orders: bigint }>>`
        SELECT date_trunc('day', "placedAt" AT TIME ZONE 'Asia/Dhaka') AS day, SUM("totalMinor")::bigint AS total, COUNT(*)::bigint AS orders
        FROM "Order"
        WHERE "placedAt" >= ${new Date(Date.now() - 14 * DAY)} AND "status" IN ('CONFIRMED','PROCESSING','SHIPPED','DELIVERED')
        GROUP BY 1 ORDER BY 1`,
    ]);

  const revenueMinor = revenue._sum.totalMinor ?? 0;
  return {
    days,
    revenueMinor,
    paidOrders: revenue._count,
    orderCount,
    aovMinor: revenue._count ? Math.round(revenueMinor / revenue._count) : 0,
    conversion: checkouts ? placed / checkouts : null,
    checkouts,
    lowStock: lowStock.filter((v) => v.stock <= v.lowStockThreshold),
    pendingReviews,
    openRequests,
    abandoned,
    recent,
    bestsellers,
    daily: daily.map((d) => ({ day: d.day, totalMinor: Number(d.total), orders: Number(d.orders) })),
  };
}
