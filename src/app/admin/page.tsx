import Link from "next/link";
import { requireStaffPage } from "@/server/auth/session";
import { dashboardStats } from "@/server/admin/analytics";
import { formatBDT } from "@/lib/money";
import { formatDate } from "@/i18n/format";
import { Badge, Card, PageHeader, Stat, Table } from "@/components/admin/ui";
import { releaseExpiredReservations } from "@/server/orders/lifecycle";

export default async function AdminDashboard() {
  await requireStaffPage();
  await releaseExpiredReservations(25); // opportunistic cleanup in addition to the cron job
  const s = await dashboardStats(30);
  const maxDay = Math.max(1, ...s.daily.map((d) => d.totalMinor));

  return (
    <>
      <PageHeader title="Dashboard" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Revenue · 30 days" value={formatBDT(s.revenueMinor)} hint="Confirmed → delivered orders" />
        <Stat label="Orders · 30 days" value={String(s.orderCount)} hint={`${s.paidOrders} counted as revenue`} />
        <Stat label="Average order value" value={formatBDT(s.aovMinor)} />
        <Stat
          label="Checkout conversion"
          value={s.conversion === null ? "—" : `${(s.conversion * 100).toFixed(1)}%`}
          hint={`${s.checkouts} checkouts started · ${s.abandoned} carts idle > 24h`}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card title="Revenue · last 14 days">
          {s.daily.length ? (
            <ul className="flex h-48 items-end gap-2" aria-label="Daily revenue">
              {s.daily.map((d) => (
                <li key={d.day.toISOString()} className="flex flex-1 flex-col items-center gap-1" title={`${formatDate(d.day, "en")}: ${formatBDT(d.totalMinor)} (${d.orders} orders)`}>
                  <span className="w-full bg-burgundy" style={{ height: `${Math.max(4, (d.totalMinor / maxDay) * 160)}px` }} />
                  <span className="text-[0.65rem] text-ink-soft">{formatDate(d.day, "en", { day: "numeric", month: "short" })}</span>
                  <span className="sr-only">{formatBDT(d.totalMinor)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-soft">No confirmed orders in the last 14 days.</p>
          )}
        </Card>
        <Card title="Needs attention">
          <ul className="space-y-2 text-sm">
            <li className="flex justify-between"><Link href="/admin/requests" className="underline">Open return / cancellation requests</Link><strong>{s.openRequests}</strong></li>
            <li className="flex justify-between"><Link href="/admin/reviews" className="underline">Reviews awaiting moderation</Link><strong>{s.pendingReviews}</strong></li>
            <li className="flex justify-between"><Link href="/admin/products" className="underline">Low-stock variants</Link><strong>{s.lowStock.length}</strong></li>
          </ul>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card title="Recent orders">
          <Table head={["Order", "Customer", "Total", "Status", "Placed"]}>
            {s.recent.map((o) => (
              <tr key={o.id}>
                <td className="px-3 py-2"><Link href={`/admin/orders/${o.id}`} className="underline">{o.number}</Link></td>
                <td className="px-3 py-2">{o.customerName}</td>
                <td className="px-3 py-2 tabular-nums">{formatBDT(o.totalMinor)}</td>
                <td className="px-3 py-2"><Badge value={o.status} /></td>
                <td className="px-3 py-2 text-ink-soft">{formatDate(o.placedAt, "en")}</td>
              </tr>
            ))}
          </Table>
        </Card>
        <div className="space-y-6">
          <Card title="Bestsellers · 30 days">
            {s.bestsellers.length ? (
              <ol className="space-y-2 text-sm">
                {s.bestsellers.map((b) => (
                  <li key={`${b.productId}-${b.nameEn}`} className="flex justify-between gap-3">
                    <span>{b.nameEn}</span>
                    <span className="text-ink-soft tabular-nums">{b._sum.quantity} sold · {formatBDT(b._sum.lineTotalMinor ?? 0)}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-ink-soft">No sales yet.</p>
            )}
          </Card>
          <Card title="Inventory alerts">
            {s.lowStock.length ? (
              <ul className="space-y-2 text-sm">
                {s.lowStock.map((v) => (
                  <li key={v.id} className="flex justify-between gap-3">
                    <Link href={`/admin/products/${v.product.id}`} className="underline">{v.product.translations[0]?.name} · {v.colorNameEn}</Link>
                    <span className={v.stock === 0 ? "text-danger" : "text-ink-soft"}>{v.stock} left</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-soft">All variants above their thresholds.</p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
