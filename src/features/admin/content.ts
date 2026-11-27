"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { parseTakaInput } from "@/lib/money";
import { ALL_DISTRICTS } from "@/lib/bd-geo";
import { requireStaff } from "@/server/auth/session";
import { audit } from "@/server/audit";
import { storeImage, UploadError } from "@/server/storage";
import type { FormResult } from "./products";

const t = (min: number, max: number) => z.string().trim().min(min, "Required").max(max);
const o = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);

const bannerSchema = z.object({
  id: z.string().min(1),
  eyebrowEn: o(80), eyebrowBn: o(80), titleEn: t(2, 120), titleBn: t(2, 120), subtitleEn: o(300), subtitleBn: o(300),
  ctaEn: o(40), ctaBn: o(40), href: z.string().trim().regex(/^\/[^\s]*$/, "Use a site path like /sarees"),
  imageAltEn: t(3, 200), imageAltBn: t(3, 200), isActive: z.boolean(),
});

export async function saveBannerAction(_prev: FormResult, form: FormData): Promise<FormResult> {
  const staff = await requireStaff();
  const parsed = bannerSchema.safeParse({ ...Object.fromEntries([...form.entries()].filter(([k]) => k !== "image")), isActive: form.get("isActive") === "on" });
  if (!parsed.success) return { ok: false, message: parsed.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`).join("; ") };
  const { id, ...data } = parsed.data;
  let imageUrl: string | undefined;
  const image = form.get("image");
  if (image instanceof File && image.size > 0) {
    try {
      imageUrl = (await storeImage(image, "banners")).url;
    } catch (e) {
      if (e instanceof UploadError) return { ok: false, message: e.message };
      throw e;
    }
  }
  await db.banner.update({ where: { id }, data: { ...data, ...(imageUrl ? { imageUrl } : {}) } });
  await audit({ actorId: staff.id, action: "banner.update", entity: "Banner", entityId: id });
  revalidatePath("/", "layout");
  return { ok: true, message: "Banner saved" };
}

const articleSchema = z.object({
  id: z.string().optional(),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lowercase-with-hyphens"),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  titleEn: t(3, 160), titleBn: t(3, 160), excerptEn: t(10, 300), excerptBn: t(10, 300),
  bodyEn: t(20, 30000), bodyBn: t(20, 30000), coverAltEn: o(200), coverAltBn: o(200), seoTitle: o(70), seoDesc: o(160),
});

export async function saveArticleAction(_prev: FormResult, form: FormData): Promise<FormResult> {
  const staff = await requireStaff();
  const parsed = articleSchema.safeParse(Object.fromEntries([...form.entries()].filter(([k]) => k !== "cover")));
  if (!parsed.success) return { ok: false, message: parsed.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`).join("; ") };
  const { id, ...data } = parsed.data;
  let coverImage: string | undefined;
  const cover = form.get("cover");
  if (cover instanceof File && cover.size > 0) {
    try {
      coverImage = (await storeImage(cover, "journal")).url;
    } catch (e) {
      if (e instanceof UploadError) return { ok: false, message: e.message };
      throw e;
    }
  }
  let savedId = id;
  try {
    const existing = id ? await db.article.findUnique({ where: { id }, select: { publishedAt: true } }) : null;
    const publishedAt = data.status === "PUBLISHED" ? existing?.publishedAt ?? new Date() : existing?.publishedAt ?? null;
    const row = id
      ? await db.article.update({ where: { id }, data: { ...data, publishedAt, ...(coverImage ? { coverImage } : {}) } })
      : await db.article.create({ data: { ...data, publishedAt, coverImage: coverImage ?? null } });
    savedId = row.id;
    await audit({ actorId: staff.id, action: id ? "article.update" : "article.create", entity: "Article", entityId: row.id });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { ok: false, message: "That slug is already used" };
    throw e;
  }
  revalidatePath("/", "layout");
  if (!id) redirect(`/admin/content/articles/${savedId}`);
  return { ok: true, message: "Article saved" };
}

const zoneSchema = z.object({
  id: z.string().min(1),
  fee: z.string(),
  freeOver: z.string().optional(),
  etaMinDays: z.coerce.number().int().min(0).max(30),
  etaMaxDays: z.coerce.number().int().min(0).max(60),
  districts: z.string().max(2000).optional(),
  isActive: z.boolean(),
});

export async function saveZoneAction(_prev: FormResult, form: FormData): Promise<FormResult> {
  const staff = await requireStaff(["ADMIN"]);
  const parsed = zoneSchema.safeParse({ ...Object.fromEntries(form), isActive: form.get("isActive") === "on" });
  if (!parsed.success) return { ok: false, message: "Check the values" };
  const z0 = parsed.data;
  const feeMinor = parseTakaInput(z0.fee);
  const freeOverMinor = z0.freeOver ? parseTakaInput(z0.freeOver) : null;
  if (feeMinor === null || (z0.freeOver && freeOverMinor === null)) return { ok: false, message: "Enter amounts in taka" };
  if (z0.etaMaxDays < z0.etaMinDays) return { ok: false, message: "Maximum days must be ≥ minimum days" };
  const districts = z0.districts === undefined ? undefined : z0.districts.split(",").map((d) => d.trim()).filter(Boolean);
  const unknown = districts?.filter((d) => !ALL_DISTRICTS.some((x) => x.en === d)) ?? [];
  if (unknown.length) return { ok: false, message: `Unknown district(s): ${unknown.join(", ")}` };
  await db.shippingZone.update({
    where: { id: z0.id },
    data: { feeMinor, freeOverMinor, etaMinDays: z0.etaMinDays, etaMaxDays: z0.etaMaxDays, isActive: z0.isActive, ...(districts ? { districts } : {}) },
  });
  await audit({ actorId: staff.id, action: "zone.update", entity: "ShippingZone", entityId: z0.id, data: { feeMinor } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Zone saved" };
}
