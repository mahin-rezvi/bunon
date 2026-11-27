"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { parseTakaInput } from "@/lib/money";
import { requireStaff } from "@/server/auth/session";
import { audit } from "@/server/audit";
import type { FormResult } from "./products";

/** Approve/reject a review and keep the product's denormalised rating in sync. */
export async function moderateReviewAction(form: FormData) {
  const staff = await requireStaff();
  const { reviewId, decision } = z.object({ reviewId: z.string(), decision: z.enum(["APPROVED", "REJECTED"]) }).parse(Object.fromEntries(form));
  await db.$transaction(async (tx) => {
    const review = await tx.review.update({ where: { id: reviewId }, data: { status: decision } });
    const agg = await tx.review.aggregate({ where: { productId: review.productId, status: "APPROVED" }, _count: true, _sum: { rating: true } });
    await tx.product.update({ where: { id: review.productId }, data: { ratingCount: agg._count, ratingSum: agg._sum.rating ?? 0 } });
    await audit({ actorId: staff.id, action: `review.${decision.toLowerCase()}`, entity: "Review", entityId: reviewId }, tx);
  });
  revalidatePath("/admin/reviews");
  revalidatePath("/", "layout");
}

const couponSchema = z
  .object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,30}$/, "3–30 letters or numbers"),
    description: z.string().trim().max(200).optional(),
    type: z.enum(["PERCENT", "FIXED", "FREE_SHIPPING"]),
    value: z.string().optional(),
    minSubtotal: z.string().optional(),
    maxDiscount: z.string().optional(),
    usageLimit: z.preprocess((v) => (v === "" ? undefined : v), z.coerce.number().int().min(1).optional()),
    perCustomerLimit: z.preprocess((v) => (v === "" ? undefined : v), z.coerce.number().int().min(1).optional()),
    startsAt: z.string().optional(),
    endsAt: z.string().optional(),
  });

export async function createCouponAction(_prev: FormResult, form: FormData): Promise<FormResult> {
  const staff = await requireStaff(["ADMIN"]);
  const parsed = couponSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`).join("; ") };
  const c = parsed.data;
  let value = 0;
  if (c.type === "PERCENT") {
    value = Number(c.value);
    if (!Number.isInteger(value) || value < 1 || value > 90) return { ok: false, message: "Percent must be a whole number from 1 to 90" };
  } else if (c.type === "FIXED") {
    const v = parseTakaInput(c.value ?? "");
    if (!v) return { ok: false, message: "Enter the discount amount in taka" };
    value = v;
  }
  const money = (s?: string) => (s ? parseTakaInput(s) : null);
  const date = (s?: string) => (s ? new Date(`${s}T00:00:00+06:00`) : null); // Asia/Dhaka
  try {
    const coupon = await db.coupon.create({
      data: {
        code: c.code, description: c.description || null, type: c.type, value,
        minSubtotalMinor: money(c.minSubtotal) ?? 0, maxDiscountMinor: money(c.maxDiscount),
        usageLimit: c.usageLimit ?? null, perCustomerLimit: c.perCustomerLimit ?? null,
        startsAt: date(c.startsAt), endsAt: date(c.endsAt),
      },
    });
    await audit({ actorId: staff.id, action: "coupon.create", entity: "Coupon", entityId: coupon.id, data: { code: c.code } });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { ok: false, message: "That code already exists" };
    throw e;
  }
  revalidatePath("/admin/coupons");
  return { ok: true, message: `Coupon ${c.code} created` };
}

export async function toggleCouponAction(form: FormData) {
  const staff = await requireStaff(["ADMIN"]);
  const id = z.string().parse(form.get("id"));
  const coupon = await db.coupon.findUniqueOrThrow({ where: { id } });
  await db.coupon.update({ where: { id }, data: { isActive: !coupon.isActive } });
  await audit({ actorId: staff.id, action: coupon.isActive ? "coupon.deactivate" : "coupon.activate", entity: "Coupon", entityId: id });
  revalidatePath("/admin/coupons");
}
