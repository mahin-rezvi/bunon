import { db } from "@/lib/db";
import { requireStaffPage } from "@/server/auth/session";
import { formatBDT } from "@/lib/money";
import { formatDate } from "@/i18n/format";
import { Badge, PageHeader, Table, inputCls } from "@/components/admin/ui";

export default async function AdminCustomers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireStaffPage();
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const users = await db.user.findMany({
    where: q ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] } : {},
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { id: true, name: true, email: true, phone: true, role: true, marketingConsent: true, createdAt: true, _count: { select: { orders: true } } },
  });
  const spend = await db.order.groupBy({
    by: ["userId"],
    where: { userId: { in: users.map((u) => u.id) }, status: { in: ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] } },
    _sum: { totalMinor: true },
  });
  const spendOf = (id: string) => spend.find((s) => s.userId === id)?._sum.totalMinor ?? 0;
  const guestOrders = await db.order.count({ where: { userId: null } });

  return (
    <>
      <PageHeader title="Customers">
        <form className="flex gap-2">
          <input name="q" defaultValue={q} placeholder="Name, email or phone" className={`${inputCls} w-64`} aria-label="Search customers" />
          <button className="btn-secondary min-h-10 px-4">Search</button>
        </form>
      </PageHeader>
      <p className="mb-4 text-sm text-ink-soft">{guestOrders} orders were placed by guests without an account.</p>
      <Table head={["Name", "Email", "Phone", "Orders", "Spend", "Marketing", "Role", "Joined"]}>
        {users.map((u) => (
          <tr key={u.id}>
            <td className="px-3 py-2">{u.name}</td>
            <td className="px-3 py-2">{u.email}</td>
            <td className="px-3 py-2">{u.phone ?? "—"}</td>
            <td className="px-3 py-2 tabular-nums">{u._count.orders}</td>
            <td className="px-3 py-2 tabular-nums">{formatBDT(spendOf(u.id))}</td>
            <td className="px-3 py-2">{u.marketingConsent ? "Opted in" : "—"}</td>
            <td className="px-3 py-2"><Badge value={u.role} /></td>
            <td className="px-3 py-2 text-ink-soft">{formatDate(u.createdAt, "en")}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
