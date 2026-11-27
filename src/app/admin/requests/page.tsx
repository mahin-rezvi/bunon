import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaffPage } from "@/server/auth/session";
import { formatDate } from "@/i18n/format";
import { Badge, PageHeader, Table } from "@/components/admin/ui";
import { RequestResolver } from "@/components/admin/RequestResolver";
import { completeRequestAction } from "@/features/admin/orders";

export default async function AdminRequests() {
  await requireStaffPage();
  const requests = await db.orderRequest.findMany({
    where: { status: { in: ["OPEN", "APPROVED"] } },
    orderBy: { createdAt: "asc" },
    include: { order: { select: { id: true, number: true, status: true, customerName: true, phone: true } } },
  });
  return (
    <>
      <PageHeader title="Returns & cancellations" />
      <p className="mb-4 max-w-2xl text-sm text-ink-soft">
        Approving a cancellation cancels the order and restocks it. Approved returns stay here until the parcel is back — then move the order to
        Returned (restocks) and, for paid orders, Refunded, and mark the request completed.
      </p>
      <Table head={["Order", "Type", "Reason", "Status", "Opened", "Action"]}>
        {requests.map((r) => (
          <tr key={r.id} className="align-top">
            <td className="px-3 py-2"><Link href={`/admin/orders/${r.order.id}`} className="underline">{r.order.number}</Link><span className="block text-xs text-ink-soft">{r.order.customerName} · {r.order.phone}</span><Badge value={r.order.status} /></td>
            <td className="px-3 py-2">{r.type}</td>
            <td className="max-w-xs px-3 py-2">{r.reason}</td>
            <td className="px-3 py-2"><Badge value={r.status} /></td>
            <td className="px-3 py-2 text-ink-soft">{formatDate(r.createdAt, "en")}</td>
            <td className="px-3 py-2">
              {r.status === "OPEN" ? <RequestResolver requestId={r.id} /> : (
                <form action={completeRequestAction}><input type="hidden" name="requestId" value={r.id} /><button className="btn-secondary min-h-10 px-3">Mark completed</button></form>
              )}
            </td>
          </tr>
        ))}
      </Table>
      {requests.length === 0 ? <p className="mt-4 text-sm text-ink-soft">No open requests.</p> : null}
    </>
  );
}
