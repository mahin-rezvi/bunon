import Image from "next/image";
import Link from "next/link";
import type { Prisma } from "@generated/prisma/client";
import { db } from "@/lib/db";
import { requireStaffPage } from "@/server/auth/session";
import { formatBDT } from "@/lib/money";
import { Badge, PageHeader, Table, Tabs, inputCls } from "@/components/admin/ui";

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await requireStaffPage();
  const sp = await searchParams;
  const status = ["DRAFT", "PUBLISHED", "ARCHIVED"].includes(sp.status ?? "") ? (sp.status as "DRAFT" | "PUBLISHED" | "ARCHIVED") : undefined;
  const q = (sp.q ?? "").trim().slice(0, 60);
  const where: Prisma.ProductWhereInput = {
    ...(status ? { status } : {}),
    ...(q ? { OR: [{ sku: { contains: q, mode: "insensitive" } }, { translations: { some: { name: { contains: q, mode: "insensitive" } } } }] } : {}),
  };
  const products = await db.product.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: 200,
    select: {
      id: true, sku: true, status: true, fabric: true, weave: true, minPriceMinor: true, salesCount: true,
      translations: { where: { locale: "en" }, select: { name: true } },
      images: { orderBy: { position: "asc" }, take: 1, select: { url: true } },
      variants: { select: { stock: true, lowStockThreshold: true, isActive: true } },
    },
  });

  return (
    <>
      <PageHeader title="Products">
        <form className="flex gap-2">
          <input name="q" defaultValue={q} placeholder="Name or SKU" className={`${inputCls} w-56`} aria-label="Search products" />
          <button className="btn-secondary min-h-10 px-4">Search</button>
        </form>
        <Link href="/admin/products/import" className="btn-secondary min-h-10 px-4">Import from supplier</Link>
        <Link href="/admin/products/new" className="btn-primary min-h-10 px-4">New product</Link>
      </PageHeader>
      <Tabs active={status ?? "ALL"} items={[{ key: "ALL", label: "All", href: "/admin/products" }, ...["PUBLISHED", "DRAFT", "ARCHIVED"].map((s) => ({ key: s, label: s.toLowerCase(), href: `/admin/products?status=${s}` }))]} />
      <Table head={["", "Product", "SKU", "Fabric / weave", "From", "Stock", "Sold", "Status"]}>
        {products.map((p) => {
          const stock = p.variants.filter((v) => v.isActive).reduce((n, v) => n + v.stock, 0);
          const low = p.variants.some((v) => v.isActive && v.stock <= v.lowStockThreshold);
          return (
            <tr key={p.id} className="hover:bg-paper">
              <td className="w-14 px-3 py-2">
                {p.images[0] ? <Image src={p.images[0].url} alt="" width={40} height={50} className="h-12 w-10 object-cover" /> : null}
              </td>
              <td className="px-3 py-2"><Link href={`/admin/products/${p.id}`} className="font-medium underline">{p.translations[0]?.name ?? p.sku}</Link></td>
              <td className="px-3 py-2 font-mono text-xs">{p.sku}</td>
              <td className="px-3 py-2">{p.fabric} · {p.weave}</td>
              <td className="px-3 py-2 tabular-nums">{formatBDT(p.minPriceMinor)}</td>
              <td className={`px-3 py-2 tabular-nums ${low ? "text-danger" : ""}`}>{stock}</td>
              <td className="px-3 py-2 tabular-nums">{p.salesCount}</td>
              <td className="px-3 py-2"><Badge value={p.status} /></td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}
