import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireStaffPage } from "@/server/auth/session";
import { allowedNextStatuses } from "@/server/orders/state-machine";
import { formatBDT } from "@/lib/money";
import { formatDate } from "@/i18n/format";
import { Badge, Card, PageHeader, Table } from "@/components/admin/ui";
import { TransitionForm } from "@/components/admin/TransitionForm";
import { RequestResolver } from "@/components/admin/RequestResolver";

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage();
  const { id } = await params;
  const o = await db.order.findUnique({
    where: { id },
    include: {
      items: true, shipment: true, invoice: true,
      events: { orderBy: { createdAt: "asc" } },
      payments: { orderBy: { createdAt: "desc" } },
      requests: { orderBy: { createdAt: "desc" } },
      emails: { orderBy: { createdAt: "desc" }, take: 20 },
      user: { select: { email: true } },
    },
  });
  if (!o) notFound();
  const allowed = allowedNextStatuses(o.status).filter((s) => s !== "REFUNDED" || o.paymentStatus === "PAID");
  const fmt = (d: Date) => formatDate(d, "en", { dateStyle: "medium", timeStyle: "short" });

  return (
    <>
      <PageHeader title={o.number}>
        <Badge value={o.status} />
        <Badge value={o.paymentStatus} />
        <a className="btn-secondary min-h-10 px-4" href={`/api/orders/${o.number}/invoice`}>Invoice PDF</a>
      </PageHeader>

      {o.events.some((e) => e.note?.includes("REFUND REQUIRED")) ? (
        <p className="mb-6 border-l-4 border-danger bg-danger/5 p-4 text-sm text-danger">A payment arrived after this order lost its stock reservation. Refund the customer, then mark the order Refunded.</p>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <Card title="Items">
            <Table head={["Item", "SKU", "Qty", "Unit", "Total"]}>
              {o.items.map((i) => (
                <tr key={i.id}>
                  <td className="px-3 py-2">{i.nameEn}<span className="block text-xs text-ink-soft">{i.colorNameEn}</span></td>
                  <td className="px-3 py-2 font-mono text-xs">{i.sku}</td>
                  <td className="px-3 py-2">{i.quantity}</td>
                  <td className="px-3 py-2 tabular-nums">{formatBDT(i.unitPriceMinor)}</td>
                  <td className="px-3 py-2 tabular-nums">{formatBDT(i.lineTotalMinor)}</td>
                </tr>
              ))}
            </Table>
            <dl className="mt-4 ml-auto max-w-xs space-y-1 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatBDT(o.subtotalMinor)}</dd></div>
              {o.discountMinor ? <div className="flex justify-between"><dt>Discount {o.couponCode}</dt><dd>− {formatBDT(o.discountMinor)}</dd></div> : null}
              <div className="flex justify-between"><dt>Delivery ({o.shippingZoneCode})</dt><dd>{formatBDT(o.shippingMinor)}</dd></div>
              <div className="flex justify-between font-medium"><dt>Total</dt><dd>{formatBDT(o.totalMinor)}</dd></div>
            </dl>
          </Card>

          <Card title="Payments">
            <Table head={["Method", "Transaction", "Amount", "Status", "Provider ref", "Verified"]}>
              {o.payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-2">{p.method}</td>
                  <td className="px-3 py-2 font-mono text-xs">{p.transactionId}</td>
                  <td className="px-3 py-2">{formatBDT(p.amountMinor)}</td>
                  <td className="px-3 py-2"><Badge value={p.status} />{p.failureReason ? <span className="block text-xs text-danger">{p.failureReason}</span> : null}</td>
                  <td className="px-3 py-2 font-mono text-xs">{p.providerRef ?? "—"}</td>
                  <td className="px-3 py-2 text-xs">{p.verifiedAt ? fmt(p.verifiedAt) : "—"}</td>
                </tr>
              ))}
            </Table>
          </Card>

          <Card title="Timeline">
            <ol className="space-y-2 text-sm">
              {o.events.map((e) => (
                <li key={e.id}>
                  <span className="text-ink-soft">{fmt(e.createdAt)}</span> · {e.fromStatus ? `${e.fromStatus} → ` : ""}<strong>{e.toStatus}</strong>
                  {e.note ? <span className="text-ink-soft"> — {e.note}</span> : null}
                </li>
              ))}
            </ol>
          </Card>

          <Card title="Emails">
            {o.emails.length ? (
              <ul className="space-y-1 text-sm">
                {o.emails.map((e) => (
                  <li key={e.id}>{fmt(e.createdAt)} · {e.template} → {e.to} · <Badge value={e.status} />{e.error ? <span className="text-xs text-ink-soft"> ({e.error})</span> : null}</li>
                ))}
              </ul>
            ) : <p className="text-sm text-ink-soft">No email on file for this order.</p>}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Update status"><TransitionForm orderId={o.id} allowed={[...allowed]} /></Card>
          {o.requests.length ? (
            <Card title="Customer requests">
              <ul className="space-y-4">
                {o.requests.map((r) => (
                  <li key={r.id} className="text-sm">
                    <p><strong>{r.type}</strong> · <Badge value={r.status} /> · {fmt(r.createdAt)}</p>
                    <p className="mt-1 text-ink-soft">{r.reason}</p>
                    {r.status === "OPEN" ? <RequestResolver requestId={r.id} /> : r.resolutionNote ? <p className="mt-1 text-xs">Note: {r.resolutionNote}</p> : null}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
          <Card title="Customer">
            <p className="text-sm">{o.customerName}<br />{o.phone}<br />{o.email ?? "no email"}{o.user ? <span className="block text-xs text-ink-soft">Account: {o.user.email}</span> : <span className="block text-xs text-ink-soft">Guest checkout</span>}</p>
            <p className="mt-3 text-sm">{o.line1}{o.line2 ? `, ${o.line2}` : ""}<br />{o.upazila}, {o.district}, {o.division} {o.postcode ?? ""}</p>
            {o.deliveryInstructions ? <p className="mt-2 text-sm italic">“{o.deliveryInstructions}”</p> : null}
          </Card>
          {o.shipment ? (
            <Card title="Shipment">
              <p className="text-sm"><Badge value={o.shipment.status} /> {o.shipment.carrier} {o.shipment.trackingNumber}</p>
            </Card>
          ) : null}
          <Link href="/admin/orders" className="text-sm underline">← All orders</Link>
        </div>
      </div>
    </>
  );
}
