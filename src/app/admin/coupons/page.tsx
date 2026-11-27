import { db } from "@/lib/db";
import { requireStaffPage } from "@/server/auth/session";
import { formatBDT } from "@/lib/money";
import { formatDate } from "@/i18n/format";
import { Badge, Card, PageHeader, Table } from "@/components/admin/ui";
import { toggleCouponAction } from "@/features/admin/marketing";
import { CouponForm } from "@/components/admin/CouponForm";

export default async function AdminCoupons() {
  const staff = await requireStaffPage();
  const coupons = await db.coupon.findMany({ orderBy: { createdAt: "desc" } });
  const isAdmin = staff.role === "ADMIN";
  return (
    <>
      <PageHeader title="Coupons" />
      <Table head={["Code", "Discount", "Minimum", "Used", "Valid", "Status", ""]}>
        {coupons.map((c) => (
          <tr key={c.id}>
            <td className="px-3 py-2 font-mono">{c.code}<span className="block font-sans text-xs text-ink-soft">{c.description}</span></td>
            <td className="px-3 py-2">
              {c.type === "PERCENT" ? `${c.value}%${c.maxDiscountMinor ? ` (max ${formatBDT(c.maxDiscountMinor)})` : ""}` : c.type === "FIXED" ? formatBDT(c.value) : "Free delivery"}
            </td>
            <td className="px-3 py-2">{formatBDT(c.minSubtotalMinor)}</td>
            <td className="px-3 py-2 tabular-nums">{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}{c.perCustomerLimit ? <span className="block text-xs text-ink-soft">{c.perCustomerLimit}/customer</span> : null}</td>
            <td className="px-3 py-2 text-xs">{c.startsAt ? formatDate(c.startsAt, "en") : "—"} → {c.endsAt ? formatDate(c.endsAt, "en") : "no end"}</td>
            <td className="px-3 py-2"><Badge value={c.isActive ? "APPROVED" : "ARCHIVED"} /></td>
            <td className="px-3 py-2">
              {isAdmin ? (
                <form action={toggleCouponAction}><input type="hidden" name="id" value={c.id} /><button className="underline">{c.isActive ? "Deactivate" : "Activate"}</button></form>
              ) : null}
            </td>
          </tr>
        ))}
      </Table>
      {isAdmin ? (
        <Card title="Create coupon" className="mt-6"><CouponForm /></Card>
      ) : (
        <p className="mt-6 text-sm text-ink-soft">Only admins can create or change coupons.</p>
      )}
    </>
  );
}
