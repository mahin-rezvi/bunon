"use server";

import { db } from "@/lib/db";
import { fieldErrors, reviewSchema } from "@/lib/validation";
import { getCurrentUser } from "@/server/auth/session";
import { rateLimit } from "@/server/rate-limit";

export type ReviewEligibility = "signin" | "not-buyer" | "already" | "eligible";

/** A review requires a delivered order containing this product (verified purchase only). */
async function deliveredOrderFor(userId: string, productId: string) {
  return db.order.findFirst({
    where: { userId, status: "DELIVERED", items: { some: { productId } } },
    select: { id: true },
  });
}

export async function getReviewEligibility(productId: string): Promise<ReviewEligibility> {
  const user = await getCurrentUser();
  if (!user) return "signin";
  const existing = await db.review.findUnique({ where: { productId_userId: { productId, userId: user.id } } });
  if (existing) return "already";
  return (await deliveredOrderFor(user.id, productId)) ? "eligible" : "not-buyer";
}

export type ReviewState = { ok: boolean; errors?: Record<string, string> } | null;

export async function submitReviewAction(_prev: ReviewState, form: FormData): Promise<ReviewState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, errors: { _form: "signin" } };
  if (!(await rateLimit(`review:${user.id}`, 5, 3600))) return { ok: false, errors: { _form: "rateLimited" } };
  const parsed = reviewSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const order = await deliveredOrderFor(user.id, parsed.data.productId);
  if (!order) return { ok: false, errors: { _form: "not-buyer" } };
  try {
    await db.review.create({
      data: {
        productId: parsed.data.productId,
        userId: user.id,
        orderId: order.id,
        rating: parsed.data.rating,
        title: parsed.data.title ?? null,
        body: parsed.data.body,
        status: "PENDING", // every review is moderated before publishing
        verifiedPurchase: true,
      },
    });
  } catch {
    return { ok: false, errors: { _form: "already" } };
  }
  return { ok: true };
}
