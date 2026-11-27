"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { isLocale, type Locale } from "@/i18n/config";
import { findCartId, loadCart, setLineQuantity, type CartDTO } from "@/server/cart/service";
import { rateLimit, clientIp } from "@/server/rate-limit";

const input = z.object({
  variantId: z.string().min(1).max(40),
  quantity: z.number().int().min(0).max(10),
  locale: z.string(),
});

export type CartActionResult = { ok: boolean; cart: CartDTO; error?: "unavailable" | "invalid" | "rateLimited"; adjustedTo?: number };

async function mutate(raw: unknown, mode: "add" | "set"): Promise<CartActionResult> {
  const parsed = input.safeParse(raw);
  const locale: Locale = parsed.success && isLocale(parsed.data.locale) ? parsed.data.locale : "en";
  if (!parsed.success) return { ok: false, error: "invalid", cart: await loadCart(await findCartId(), locale) };
  if (!(await rateLimit(`cart:${await clientIp()}`, 120, 60))) {
    return { ok: false, error: "rateLimited", cart: await loadCart(await findCartId(), locale) };
  }
  const res = await setLineQuantity(parsed.data.variantId, parsed.data.quantity, mode);
  const cartId = await findCartId();
  if (res.ok && mode === "add") {
    const v = await db.productVariant.findUnique({ where: { id: parsed.data.variantId }, select: { productId: true } });
    await db.analyticsEvent.create({ data: { name: "add_to_cart", productId: v?.productId ?? null } }).catch(() => undefined);
  }
  return {
    ok: res.ok,
    cart: await loadCart(cartId, locale),
    ...(res.ok ? { adjustedTo: res.adjustedTo } : { error: res.error }),
  };
}

export async function addToCartAction(raw: { variantId: string; quantity: number; locale: string }) {
  return mutate(raw, "add");
}

export async function setCartQuantityAction(raw: { variantId: string; quantity: number; locale: string }) {
  return mutate(raw, "set");
}
