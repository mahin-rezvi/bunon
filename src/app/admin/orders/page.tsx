import Link from "next/link";
import type { Prisma } from "@generated/prisma/client";
import { OrderStatus } from "@generated/prisma/enums";
import { db } from "@/lib/db";
import { requireStaffPage } from "@/server/auth/session";
import { normalizeBdPhone } from "@/lib/phone";
import { formatBDT } from "@/lib/money";
import { formatDate } from "@/i18n/format";
import { Badge, PageHeader, Table, Tabs, inputCls } from "@/components/admin/ui";

const PAGE = 50;

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requireStaffPage();
  const sp = await searchParams;
  const status = sp.status && sp.status in OrderStatus ? (sp.status as OrderStatus) : undefined;
  const q = (sp.q ?? "").trim().slice(0, 60);
  const page = Math.max(1, Number(sp.page) || 1);
  const phone = q ? normalizeBdPhone(q) : null;
  const where: Prisma.OrderWhereInput = {
    ...(status ? { status } : {}),
    ...(q ? { OR: [{ number: { contains: q.toUpperCase() } }, { customerName: { contains: q, mode: "insensitive" } }, ...(phone ? [{ phone }] : [])] } : {}),
  };
  const [orders, total, counts] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { placedAt: "desc" },
      skip: (page - 1) * PAGE,
      take: PAGE,
      select: { id: true, number: true, customerName: true, phone: true, district: true, totalMinor: true, status: true, paymentMethod: true, paymentStatus: true, placedAt: true },
    }),
    db.order.count({ where }),
    db.order.groupBy({ by: ["status"], _count: true }),
  ]);
  const countOf = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;

  return (
    <>
      <PageHeader title="Orders">
        <form className="flex gap-2">
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <input name="q" defaultValue={q} placeholder="Order no., name or phone" className={`${inputCls} w-64`} aria-label="Search orders" />
          <button className="btn-secondary min-h-10 px-4">Search</button>
        </form>
      </PageHeader>
      <Tabs
        active={status ?? "ALL"}
        items={[
          { key: "ALL", label: "All", href: "/admin/orders" },
          ...Object.keys(OrderStatus).map((s) => ({ key: s, label: `${s.replace(/_/g, " ").toLowerCase()} (${countOf(s)})`, href: `/admin/orders?status=${s}` })),
        ]}
      />
      <Table head={["Order", "Customer", "District", "Total", "Payment", "Status", "Placed"]}>
        {orders.map((o) => (
          <tr key={o.id} className="hover:bg-paper">
            <td className="px-3 py-2"><Link href={`/admin/orders/${o.id}`} className="font-medium underline">{o.number}</Link></td>
            <td className="px-3 py-2">{o.customerName}<span className="block text-xs text-ink-soft">{o.phone}</span></td>
            <td className="px-3 py-2">{o.district}</td>
            <td className="px-3 py-2 tabular-nums">{formatBDT(o.totalMinor)}</td>
            <td className="px-3 py-2 text-xs">{o.paymentMethod} · <Badge value={o.paymentStatus} /></td>
            <td className="px-3 py-2"><Badge value={o.status} /></td>
            <td className="px-3 py-2 text-ink-soft">{formatDate(o.placedAt, "en", { dateStyle: "medium", timeStyle: "short" })}</td>
          </tr>
        ))}
      </Table>
      {orders.length === 0 ? <p className="mt-4 text-sm text-ink-soft">No orders match.</p> : null}
      <p className="mt-4 flex gap-4 text-sm">
        {page > 1 ? <Link className="underline" href={`/admin/orders?${new URLSearchParams({ ...(status ? { status } : {}), ...(q ? { q } : {}), page: String(page - 1) })}`}>← Previous</Link> : null}
        <span className="text-ink-soft">{total} orders</span>
        {page * PAGE < total ? <Link className="underline" href={`/admin/orders?${new URLSearchParams({ ...(status ? { status } : {}), ...(q ? { q } : {}), page: String(page + 1) })}`}>Next →</Link> : null}
      </p>
    </>
  );
}
