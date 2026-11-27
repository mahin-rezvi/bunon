import { db } from "@/lib/db";
import { requireStaffPage } from "@/server/auth/session";
import { formatDate } from "@/i18n/format";
import { Badge, PageHeader, Table, Tabs } from "@/components/admin/ui";
import { moderateReviewAction } from "@/features/admin/marketing";

export default async function AdminReviews({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireStaffPage();
  const sp = await searchParams;
  const status = (["PENDING", "APPROVED", "REJECTED"].includes(sp.status ?? "") ? sp.status : "PENDING") as "PENDING" | "APPROVED" | "REJECTED";
  const reviews = await db.review.findMany({
    where: { status },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: { select: { name: true, email: true } }, product: { select: { translations: { where: { locale: "en" }, select: { name: true } } } } },
  });
  return (
    <>
      <PageHeader title="Reviews" />
      <p className="mb-4 text-sm text-ink-soft">Only customers with a delivered order can submit reviews. Nothing is published until approved here.</p>
      <Tabs active={status} items={["PENDING", "APPROVED", "REJECTED"].map((s) => ({ key: s, label: s.toLowerCase(), href: `/admin/reviews?status=${s}` }))} />
      <Table head={["Product", "Rating", "Review", "Customer", "Date", "Action"]}>
        {reviews.map((r) => (
          <tr key={r.id} className="align-top">
            <td className="px-3 py-2">{r.product.translations[0]?.name}</td>
            <td className="px-3 py-2">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</td>
            <td className="max-w-md px-3 py-2">{r.title ? <strong className="block">{r.title}</strong> : null}{r.body}</td>
            <td className="px-3 py-2">{r.user.name}<span className="block text-xs text-ink-soft">{r.user.email}{r.verifiedPurchase ? " · verified" : ""}</span></td>
            <td className="px-3 py-2 text-ink-soft">{formatDate(r.createdAt, "en")}</td>
            <td className="px-3 py-2">
              <form action={moderateReviewAction} className="flex gap-2">
                <input type="hidden" name="reviewId" value={r.id} />
                {r.status !== "APPROVED" ? <button name="decision" value="APPROVED" className="btn-primary min-h-9 px-3">Approve</button> : null}
                {r.status !== "REJECTED" ? <button name="decision" value="REJECTED" className="btn-secondary min-h-9 px-3">Reject</button> : null}
              </form>
              <Badge value={r.status} />
            </td>
          </tr>
        ))}
      </Table>
      {reviews.length === 0 ? <p className="mt-4 text-sm text-ink-soft">Nothing here.</p> : null}
    </>
  );
}
