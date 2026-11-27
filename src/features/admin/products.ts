"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, type Tx } from "@/lib/db";
import { parseTakaInput } from "@/lib/money";
import { COLOR_FAMILIES, FABRICS, OCCASIONS, TRANSPARENCY, WEAVES, keysOf } from "@/lib/catalog-options";
import { requireStaff } from "@/server/auth/session";
import { audit } from "@/server/audit";
import { adjustStock, OutOfStockError } from "@/server/inventory/service";
import { storeImage, UploadError } from "@/server/storage";

export type FormResult = { ok: boolean; message?: string; errors?: Record<string, string> } | null;

const optInt = (max: number) =>
  z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), z.number().int().min(0).max(max).optional());
const text = (min: number, max: number) => z.string().trim().min(min, "Required").max(max);
const optText = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);
const optHttpsUrl = z.union([z.literal(""), z.string().trim().max(2048).url()]).transform((v) => v || null)
  .refine((value) => !value || new URL(value).protocol === "https:", "Use an HTTPS product page URL");

const productSchema = z.object({
  id: z.string().optional(),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens").max(100),
  sku: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,40}$/, "3–40 letters, numbers or hyphens"),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  fabric: z.enum(keysOf(FABRICS) as [string, ...string[]]),
  weave: z.enum(keysOf(WEAVES) as [string, ...string[]]),
  origin: optText(120),
  originVerified: z.boolean(),
  sourceUrl: optHttpsUrl,
  lengthCm: optInt(2000),
  widthCm: optInt(400),
  blousePieceIncluded: z.boolean(),
  blouseLengthCm: optInt(400),
  weightGrams: optInt(5000),
  transparency: z.union([z.enum(keysOf(TRANSPARENCY) as [string, ...string[]]), z.literal("")]).transform((v) => v || null),
  occasions: z.array(z.enum(keysOf(OCCASIONS) as [string, ...string[]])),
  categoryIds: z.array(z.string()),
  isFeatured: z.boolean(),
  isHandloom: z.boolean(),
  nameEn: text(2, 140), nameBn: text(2, 140),
  shortEn: text(5, 300), shortBn: text(5, 300),
  descEn: text(10, 5000), descBn: text(10, 5000),
  careEn: text(5, 1000), careBn: text(5, 1000),
  washingEn: optText(1000), washingBn: optText(1000),
  stylingEn: optText(1000), stylingBn: optText(1000),
  seoTitleEn: optText(70), seoDescEn: optText(160), seoTitleBn: optText(70), seoDescBn: optText(160),
});

function readProductForm(form: FormData) {
  return {
    ...Object.fromEntries(form),
    originVerified: form.get("originVerified") === "on",
    blousePieceIncluded: form.get("blousePieceIncluded") === "on",
    isFeatured: form.get("isFeatured") === "on",
    isHandloom: form.get("isHandloom") === "on",
    occasions: form.getAll("occasions").map(String),
    categoryIds: form.getAll("categoryIds").map(String),
  };
}

async function refreshMinPrice(tx: Tx, productId: string) {
  const agg = await tx.productVariant.aggregate({ where: { productId, isActive: true }, _min: { priceMinor: true } });
  await tx.product.update({ where: { id: productId }, data: { minPriceMinor: agg._min.priceMinor ?? 0 } });
}

function revalidateStorefront() {
  revalidatePath("/", "layout"); // purge ISR pages that may show this product
}

export async function saveProductAction(_prev: FormResult, form: FormData): Promise<FormResult> {
  const staff = await requireStaff();
  const parsed = productSchema.safeParse(readProductForm(form));
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { ok: false, message: "Please fix the highlighted fields.", errors };
  }
  const p = parsed.data;
  if (p.originVerified && !p.origin) return { ok: false, errors: { origin: "Enter the verified origin or untick 'verified'" } };

  const data = {
    slug: p.slug, sku: p.sku, status: p.status, fabric: p.fabric, weave: p.weave, origin: p.origin, originVerified: p.originVerified, sourceUrl: p.sourceUrl,
    lengthCm: p.lengthCm ?? null, widthCm: p.widthCm ?? null, blousePieceIncluded: p.blousePieceIncluded,
    blouseLengthCm: p.blousePieceIncluded ? p.blouseLengthCm ?? null : null, weightGrams: p.weightGrams ?? null,
    transparency: p.transparency, occasions: p.occasions, isFeatured: p.isFeatured, isHandloom: p.isHandloom,
  };
  const tr = (locale: "en" | "bn") => {
    const s = locale === "en" ? "En" : "Bn";
    const g = (k: string) => (p as Record<string, unknown>)[`${k}${s}`] as string | null;
    return {
      name: g("name")!, shortDescription: g("short")!, description: g("desc")!, careInstructions: g("care")!,
      washing: g("washing"), styling: g("styling"), seoTitle: g("seoTitle"), seoDescription: g("seoDesc"),
    };
  };

  let id = p.id;
  try {
    id = await db.$transaction(async (tx) => {
      const existing = p.id ? await tx.product.findUnique({ where: { id: p.id }, select: { publishedAt: true } }) : null;
      const publishedAt = p.status === "PUBLISHED" ? existing?.publishedAt ?? new Date() : existing?.publishedAt ?? null;
      const product = p.id
        ? await tx.product.update({ where: { id: p.id }, data: { ...data, publishedAt } })
        : await tx.product.create({ data: { ...data, publishedAt } });
      for (const locale of ["en", "bn"] as const) {
        await tx.productTranslation.upsert({
          where: { productId_locale: { productId: product.id, locale } },
          create: { productId: product.id, locale, ...tr(locale) },
          update: tr(locale),
        });
      }
      await tx.productCategory.deleteMany({ where: { productId: product.id } });
      if (p.categoryIds.length) await tx.productCategory.createMany({ data: p.categoryIds.map((categoryId) => ({ productId: product.id, categoryId })) });
      await audit({ actorId: staff.id, action: p.id ? "product.update" : "product.create", entity: "Product", entityId: product.id, data: { status: p.status } }, tx);
      return product.id;
    });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { ok: false, message: "That slug or SKU is already used by another product." };
    throw e;
  }
  revalidateStorefront();
  if (!p.id) redirect(`/admin/products/${id}?created=1`);
  return { ok: true, message: "Saved" };
}

const variantSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional(),
  sku: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,40}$/, "Invalid SKU"),
  colorNameEn: text(1, 60), colorNameBn: text(1, 60),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Hex colour like #541C30"),
  colorFamily: z.enum(keysOf(COLOR_FAMILIES) as [string, ...string[]]),
  price: z.string(),
  compareAt: z.string().optional(),
  lowStockThreshold: z.coerce.number().int().min(0).max(100),
  initialStock: z.coerce.number().int().min(0).max(10000).optional(),
  isActive: z.boolean(),
});

export async function saveVariantAction(_prev: FormResult, form: FormData): Promise<FormResult> {
  const staff = await requireStaff();
  const parsed = variantSchema.safeParse({ ...Object.fromEntries(form), isActive: form.get("isActive") === "on" });
  if (!parsed.success) return { ok: false, message: parsed.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`).join("; ") };
  const v = parsed.data;
  const priceMinor = parseTakaInput(v.price);
  const compareAtMinor = v.compareAt ? parseTakaInput(v.compareAt) : null;
  if (!priceMinor || priceMinor <= 0) return { ok: false, message: "Enter a valid price in taka" };
  if (v.compareAt && (compareAtMinor === null || compareAtMinor <= priceMinor)) return { ok: false, message: "Compare-at price must be higher than the price" };

  const data = { sku: v.sku, colorNameEn: v.colorNameEn, colorNameBn: v.colorNameBn, colorHex: v.colorHex.toUpperCase(), colorFamily: v.colorFamily, priceMinor, compareAtMinor, lowStockThreshold: v.lowStockThreshold, isActive: v.isActive };
  try {
    await db.$transaction(async (tx) => {
      if (v.variantId) {
        await tx.productVariant.update({ where: { id: v.variantId, productId: v.productId }, data });
      } else {
        const count = await tx.productVariant.count({ where: { productId: v.productId } });
        const created = await tx.productVariant.create({ data: { ...data, productId: v.productId, stock: 0, position: count } });
        if (v.initialStock) await adjustStock(tx, created.id, v.initialStock, staff.id, "Initial stock");
      }
      await refreshMinPrice(tx, v.productId);
      await audit({ actorId: staff.id, action: v.variantId ? "variant.update" : "variant.create", entity: "Product", entityId: v.productId, data: { sku: v.sku, priceMinor } }, tx);
    });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { ok: false, message: "That variant SKU already exists." };
    throw e;
  }
  revalidateStorefront();
  revalidatePath(`/admin/products/${v.productId}`);
  return { ok: true, message: "Variant saved" };
}

export async function adjustStockAction(_prev: FormResult, form: FormData): Promise<FormResult> {
  const staff = await requireStaff();
  const { variantId, productId, delta, note } = z
    .object({ variantId: z.string().min(1), productId: z.string().min(1), delta: z.coerce.number().int().min(-10000).max(10000), note: z.string().trim().max(200).optional() })
    .parse(Object.fromEntries(form));
  if (delta === 0) return { ok: false, message: "Enter a non-zero change" };
  try {
    await db.$transaction((tx) => adjustStock(tx, variantId, delta, staff.id, note || undefined));
  } catch (e) {
    if (e instanceof OutOfStockError) return { ok: false, message: "Stock cannot go below zero" };
    throw e;
  }
  revalidateStorefront();
  revalidatePath(`/admin/products/${productId}`);
  return { ok: true, message: `Stock ${delta > 0 ? "+" : ""}${delta}` };
}

export async function uploadImageAction(_prev: FormResult, form: FormData): Promise<FormResult> {
  const staff = await requireStaff();
  const input = z
    .object({
      productId: z.string().min(1),
      kind: z.enum(["GALLERY", "DETAIL", "BORDER", "PALLU", "TEXTURE"]),
      altEn: text(3, 200), altBn: text(3, 200),
      variantId: z.string().optional().transform((v) => v || null),
      position: z.coerce.number().int().min(0).max(999),
    })
    .safeParse(Object.fromEntries([...form.entries()].filter(([k]) => k !== "file")));
  if (!input.success) return { ok: false, message: "Alt text (both languages) is required for accessibility." };
  const file = form.get("file");
  if (!(file instanceof File)) return { ok: false, message: "Choose an image" };
  try {
    const stored = await storeImage(file, "products");
    await db.productImage.create({ data: { ...input.data, url: stored.url, width: stored.width, height: stored.height } });
    await audit({ actorId: staff.id, action: "image.upload", entity: "Product", entityId: input.data.productId, data: { url: stored.url } });
  } catch (e) {
    if (e instanceof UploadError) return { ok: false, message: e.message };
    throw e;
  }
  revalidateStorefront();
  revalidatePath(`/admin/products/${input.data.productId}`);
  return { ok: true, message: "Image uploaded" };
}

export async function updateImageAction(form: FormData) {
  const staff = await requireStaff();
  const { imageId, productId, position, intent } = z
    .object({ imageId: z.string(), productId: z.string(), position: z.coerce.number().int().min(0).max(999), intent: z.enum(["save", "delete"]) })
    .parse(Object.fromEntries(form));
  if (intent === "delete") await db.productImage.delete({ where: { id: imageId, productId } });
  else await db.productImage.update({ where: { id: imageId, productId }, data: { position } });
  await audit({ actorId: staff.id, action: `image.${intent}`, entity: "Product", entityId: productId, data: { imageId } });
  revalidateStorefront();
  revalidatePath(`/admin/products/${productId}`);
}
