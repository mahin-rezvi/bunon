import Link from "next/link";
import { createHash } from "node:crypto";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { minorToInput } from "@/lib/money";
import { requireStaffPage } from "@/server/auth/session";
import { formatDate } from "@/i18n/format";
import { Card, PageHeader } from "@/components/admin/ui";
import { ProductForm, type ProductFormValues } from "@/components/admin/ProductForm";
import { VariantEditor } from "@/components/admin/VariantEditor";
import { ImageManager } from "@/components/admin/ImageManager";

const EMPTY_TR = { name: "", short: "", desc: "", care: "", washing: "", styling: "", seoTitle: "", seoDesc: "" };

export default async function AdminProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sourceUrl?: string; sourceTitle?: string; sourceDescription?: string }> }) {
  await requireStaffPage();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const categories = await db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, nameEn: true } });

  if (id === "new") {
    const sourceUrl = (sp.sourceUrl ?? "").slice(0, 2048);
    const sourceTitle = (sp.sourceTitle ?? "").trim().slice(0, 140);
    const sourceDescription = (sp.sourceDescription ?? "").trim().slice(0, 5000);
    const slugBase = sourceTitle.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 75).replace(/-+$/g, "");
    const sourceHash = sourceUrl ? createHash("sha256").update(sourceUrl).digest("hex").slice(0, 8).toUpperCase() : "";
    const values: ProductFormValues = {
      slug: sourceTitle ? `${slugBase || "saree"}-${sourceHash.toLowerCase()}` : "",
      sku: sourceUrl ? `SRC-${sourceHash}` : "", status: "DRAFT", fabric: "cotton", weave: "handloom", origin: "", originVerified: false, sourceUrl, lengthCm: "548", widthCm: "117",
      blousePieceIncluded: true, blouseLengthCm: "80", weightGrams: "", transparency: "", occasions: [], categoryIds: [], isFeatured: false, isHandloom: true,
      tr: {
        en: {
          ...EMPTY_TR,
          name: sourceTitle,
          short: sourceDescription.slice(0, 300),
          desc: sourceDescription,
        },
        bn: EMPTY_TR,
      },
    };
    return (
      <>
        <PageHeader title="New product" />
        <p className="mb-4 text-sm text-ink-soft">Create the product as a draft, then verify the details, add Bangla copy, your selling price, colour variants, stock and authorized product images before publishing.</p>
        <ProductForm values={values} categories={categories} />
      </>
    );
  }

  const p = await db.product.findUnique({
    where: { id },
    include: {
      translations: true,
      variants: { orderBy: { position: "asc" } },
      images: { orderBy: { position: "asc" } },
      categories: true,
    },
  });
  if (!p) notFound();
  const movements = await db.inventoryMovement.findMany({
    where: { variant: { productId: id } },
    orderBy: { createdAt: "desc" },
    take: 15,
    include: { variant: { select: { sku: true } } },
  });
  const tr = (l: "en" | "bn") => {
    const t = p.translations.find((x) => x.locale === l);
    return t
      ? { name: t.name, short: t.shortDescription, desc: t.description, care: t.careInstructions, washing: t.washing ?? "", styling: t.styling ?? "", seoTitle: t.seoTitle ?? "", seoDesc: t.seoDescription ?? "" }
      : EMPTY_TR;
  };
  const values: ProductFormValues = {
    id: p.id, slug: p.slug, sku: p.sku, status: p.status, fabric: p.fabric, weave: p.weave, origin: p.origin ?? "", originVerified: p.originVerified, sourceUrl: p.sourceUrl ?? "",
    lengthCm: p.lengthCm?.toString() ?? "", widthCm: p.widthCm?.toString() ?? "", blousePieceIncluded: p.blousePieceIncluded,
    blouseLengthCm: p.blouseLengthCm?.toString() ?? "", weightGrams: p.weightGrams?.toString() ?? "", transparency: p.transparency ?? "",
    occasions: p.occasions, categoryIds: p.categories.map((c) => c.categoryId), isFeatured: p.isFeatured, isHandloom: p.isHandloom,
    tr: { en: tr("en"), bn: tr("bn") },
  };

  return (
    <>
      <PageHeader title={tr("en").name || p.sku}>
        {p.status === "PUBLISHED" ? <Link href={`/en/product/${p.slug}`} className="btn-secondary min-h-10 px-4" target="_blank">View in store ↗</Link> : null}
      </PageHeader>
      <div className="space-y-6">
        <Card title="Details"><ProductForm values={values} categories={categories} /></Card>
        <Card title="Colour variants, price & stock">
          <div className="space-y-4">
            {p.variants.map((v) => (
              <VariantEditor
                key={v.id}
                productId={p.id}
                v={{
                  id: v.id, sku: v.sku, colorNameEn: v.colorNameEn, colorNameBn: v.colorNameBn, colorHex: v.colorHex, colorFamily: v.colorFamily,
                  price: minorToInput(v.priceMinor), compareAt: v.compareAtMinor ? minorToInput(v.compareAtMinor) : "",
                  lowStockThreshold: v.lowStockThreshold, isActive: v.isActive, stock: v.stock,
                }}
              />
            ))}
            <details className="border border-dashed border-line-strong p-3">
              <summary className="cursor-pointer text-sm font-medium">Add a colour variant</summary>
              <div className="mt-3">
                <VariantEditor productId={p.id} v={{ sku: `${p.sku}-`, colorNameEn: "", colorNameBn: "", colorHex: "#541C30", colorFamily: "maroon", price: "", compareAt: "", lowStockThreshold: 2, isActive: true }} />
              </div>
            </details>
          </div>
        </Card>
        <Card title="Images">
          <ImageManager
            productId={p.id}
            images={p.images.map((i) => ({ id: i.id, url: i.url, altEn: i.altEn, kind: i.kind, position: i.position, variantId: i.variantId }))}
            variants={p.variants.map((v) => ({ id: v.id, label: v.colorNameEn }))}
          />
        </Card>
        <Card title="Recent inventory movements">
          <ul className="space-y-1 text-sm">
            {movements.map((m) => (
              <li key={m.id}>
                <span className="text-ink-soft">{formatDate(m.createdAt, "en", { dateStyle: "medium", timeStyle: "short" })}</span> · {m.variant.sku} ·{" "}
                <strong className={m.delta < 0 ? "text-danger" : "text-success"}>{m.delta > 0 ? "+" : ""}{m.delta}</strong> · {m.reason.toLowerCase().replace(/_/g, " ")}
                {m.note ? ` — ${m.note}` : ""}
              </li>
            ))}
            {movements.length === 0 ? <li className="text-ink-soft">No movements yet.</li> : null}
          </ul>
        </Card>
      </div>
    </>
  );
}
