"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";

export type WishlistResult = { ok: true; wishlisted: boolean; ids: string[] } | { ok: false; requiresAuth: true };

export async function toggleWishlistAction(productId: string): Promise<WishlistResult> {
  const id = z.string().min(1).max(40).parse(productId);
  const user = await getCurrentUser();
  if (!user) return { ok: false, requiresAuth: true };
  const key = { userId_productId: { userId: user.id, productId: id } };
  const existing = await db.wishlistItem.findUnique({ where: key });
  if (existing) await db.wishlistItem.delete({ where: key });
  else {
    const product = await db.product.findFirst({ where: { id, status: "PUBLISHED" }, select: { id: true } });
    if (product) await db.wishlistItem.create({ data: { userId: user.id, productId: id } });
  }
  const ids = (await db.wishlistItem.findMany({ where: { userId: user.id }, select: { productId: true } })).map((w) => w.productId);
  return { ok: true, wishlisted: !existing, ids };
}
