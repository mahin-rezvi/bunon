import "server-only";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { hashToken, randomToken } from "@/lib/crypto";
import type { Locale } from "@/i18n/config";
import { getCurrentUser } from "@/server/auth/session";
import { pickTranslation } from "@/server/catalog/dto";

export const MAX_LINE_QTY = 10;
const CART_COOKIE = process.env.NODE_ENV === "production" ? "__Host-cart" : "cart";
const CART_DAYS = 60;

export type CartLineDTO = {
  variantId: string;
  productSlug: string;
  name: string;
  colorName: string;
  colorHex: string;
  sku: string;
  imageUrl: string | null;
  imageAlt: string;
  unitPriceMinor: number;
  compareAtMinor: number | null;
  quantity: number;
  stock: number;
  available: boolean;
  lineTotalMinor: number;
};

export type CartDTO = { lines: CartLineDTO[]; count: number; subtotalMinor: number };
export const EMPTY_CART: CartDTO = { lines: [], count: 0, subtotalMinor: 0 };

/** Find the current cart without creating one (safe in any server context). */
export async function findCartId(): Promise<string | null> {
  const user = await getCurrentUser();
  if (user) {
    const cart = await db.cart.findUnique({ where: { userId: user.id }, select: { id: true } });
    return cart?.id ?? null;
  }
  const token = (await cookies()).get(CART_COOKIE)?.value;
  if (!token) return null;
  const cart = await db.cart.findUnique({ where: { tokenHash: hashToken(token) }, select: { id: true } });
  return cart?.id ?? null;
}

/** Find or create the cart. Sets a cookie for guests — call from Server Actions / Route Handlers only. */
export async function ensureCartId(): Promise<string> {
  const existing = await findCartId();
  if (existing) return existing;
  const user = await getCurrentUser();
  if (user) {
    const cart = await db.cart.upsert({ where: { userId: user.id }, create: { userId: user.id }, update: {}, select: { id: true } });
    return cart.id;
  }
  const token = randomToken(24);
  const cart = await db.cart.create({ data: { tokenHash: hashToken(token) }, select: { id: true } });
  (await cookies()).set(CART_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: CART_DAYS * 86400,
  });
  return cart.id;
}

export async function loadCart(cartId: string | null, locale: Locale): Promise<CartDTO> {
  if (!cartId) return EMPTY_CART;
  const items = await db.cartItem.findMany({
    where: { cartId },
    orderBy: { createdAt: "asc" },
    include: {
      variant: {
        include: {
          product: {
            select: {
              slug: true,
              status: true,
              translations: { where: { locale: { in: [locale, "en"] } }, select: { locale: true, name: true } },
              images: { orderBy: { position: "asc" }, take: 1, select: { url: true, altEn: true, altBn: true } },
            },
          },
        },
      },
    },
  });
  const lines: CartLineDTO[] = items.map((item) => {
    const v = item.variant;
    const p = v.product;
    const available = v.isActive && p.status === "PUBLISHED" && v.stock > 0;
    const quantity = Math.min(item.quantity, Math.max(v.stock, 0)) || item.quantity;
    return {
      variantId: v.id,
      productSlug: p.slug,
      name: pickTranslation(p.translations, locale)?.name ?? p.slug,
      colorName: locale === "bn" ? v.colorNameBn : v.colorNameEn,
      colorHex: v.colorHex,
      sku: v.sku,
      imageUrl: p.images[0]?.url ?? null,
      imageAlt: (locale === "bn" ? p.images[0]?.altBn : p.images[0]?.altEn) ?? "",
      unitPriceMinor: v.priceMinor,
      compareAtMinor: v.compareAtMinor,
      quantity,
      stock: v.stock,
      available,
      lineTotalMinor: available ? v.priceMinor * quantity : 0,
    };
  });
  const purchasable = lines.filter((l) => l.available);
  return {
    lines,
    count: purchasable.reduce((n, l) => n + l.quantity, 0),
    subtotalMinor: purchasable.reduce((s, l) => s + l.lineTotalMinor, 0),
  };
}

export async function getCart(locale: Locale): Promise<CartDTO> {
  return loadCart(await findCartId(), locale);
}

export type CartMutationResult = { ok: true; adjustedTo?: number } | { ok: false; error: "unavailable" | "invalid" };

export async function setLineQuantity(variantId: string, quantity: number, mode: "add" | "set"): Promise<CartMutationResult> {
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 100) return { ok: false, error: "invalid" };
  const variant = await db.productVariant.findUnique({
    where: { id: variantId },
    select: { id: true, stock: true, isActive: true, product: { select: { status: true } } },
  });
  const cartId = await ensureCartId();

  if (mode === "set" && quantity === 0) {
    await db.cartItem.deleteMany({ where: { cartId, variantId } });
    return { ok: true };
  }
  if (!variant || !variant.isActive || variant.product.status !== "PUBLISHED" || variant.stock <= 0) {
    return { ok: false, error: "unavailable" };
  }

  const existing = await db.cartItem.findUnique({ where: { cartId_variantId: { cartId, variantId } } });
  const requested = mode === "add" ? (existing?.quantity ?? 0) + quantity : quantity;
  const allowed = Math.min(requested, variant.stock, MAX_LINE_QTY);
  if (allowed <= 0) return { ok: false, error: "unavailable" };

  await db.cartItem.upsert({
    where: { cartId_variantId: { cartId, variantId } },
    create: { cartId, variantId, quantity: allowed },
    update: { quantity: allowed },
  });
  await db.cart.update({ where: { id: cartId }, data: { updatedAt: new Date() } });
  return allowed < requested ? { ok: true, adjustedTo: allowed } : { ok: true };
}

/** After sign-in: fold the guest cart into the user's cart, then drop the guest cookie. */
export async function mergeGuestCartInto(userId: string) {
  const jar = await cookies();
  const token = jar.get(CART_COOKIE)?.value;
  if (!token) return;
  const guest = await db.cart.findUnique({ where: { tokenHash: hashToken(token) }, include: { items: { include: { variant: { select: { stock: true } } } } } });
  jar.delete(CART_COOKIE);
  if (!guest || guest.userId) return;

  await db.$transaction(async (tx) => {
    const userCart = await tx.cart.upsert({ where: { userId }, create: { userId }, update: {}, include: { items: true } });
    for (const item of guest.items) {
      const current = userCart.items.find((i) => i.variantId === item.variantId)?.quantity ?? 0;
      const quantity = Math.min(current + item.quantity, item.variant.stock, MAX_LINE_QTY);
      if (quantity <= 0) continue;
      await tx.cartItem.upsert({
        where: { cartId_variantId: { cartId: userCart.id, variantId: item.variantId } },
        create: { cartId: userCart.id, variantId: item.variantId, quantity },
        update: { quantity },
      });
    }
    await tx.cart.delete({ where: { id: guest.id } });
  });
}

export async function clearCart(cartId: string) {
  await db.cartItem.deleteMany({ where: { cartId } });
}
