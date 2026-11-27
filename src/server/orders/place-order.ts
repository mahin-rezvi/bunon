import "server-only";
import { db, type Tx } from "@/lib/db";
import { hashToken, randomToken } from "@/lib/crypto";
import { site } from "@/lib/site";
import type { CheckoutInput } from "@/lib/validation";
import type { PaymentMethod } from "@generated/prisma/enums";
import { computeTotals, type CouponRule } from "@/server/pricing/totals";
import { resolveZone } from "@/server/shipping/zones";
import { OutOfStockError, reserveStock } from "@/server/inventory/service";
import { getProvider } from "@/server/payments/registry";
import { notifyOrder } from "./notify";

export const RESERVATION_MINUTES = 30;

export type PlaceOrderResult =
  | { ok: true; orderNumber: string; accessToken: string | null; redirectUrl: string | null }
  | { ok: false; error: "emptyCart" | "stock" | "coupon" | "paymentInit" | "generic"; unavailable?: string[] };

export class CouponError extends Error {}

/** Atomic yearly sequence → "BN-2026-000123". */
async function nextOrderNumber(tx: Tx): Promise<string> {
  const year = new Date().getFullYear();
  const key = `order-${year}`;
  const rows = await tx.$queryRaw<Array<{ value: number }>>`
    INSERT INTO "Counter" ("key", "value") VALUES (${key}, 1)
    ON CONFLICT ("key") DO UPDATE SET "value" = "Counter"."value" + 1
    RETURNING "value"`;
  return `BN-${year}-${String(rows[0]!.value).padStart(6, "0")}`;
}

function newTransactionId(orderNumber: string) {
  return `${orderNumber}-${randomToken(6).replace(/[^A-Za-z0-9]/g, "")}`.slice(0, 40);
}

/**
 * Place an order from the server-side cart. Everything that matters — prices, stock,
 * coupon eligibility, delivery fee, totals — is recomputed here from the database.
 * Nothing financial from the client is trusted.
 */
export async function placeOrder(
  input: CheckoutInput,
  ctx: { cartId: string | null; userId: string | null; allowedMethods: PaymentMethod[] },
): Promise<PlaceOrderResult> {
  // Idempotency: a retried submission returns the order it already created.
  const existing = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey }, select: { number: true } });
  if (existing) return { ok: true, orderNumber: existing.number, accessToken: null, redirectUrl: null };

  if (!ctx.allowedMethods.includes(input.paymentMethod)) return { ok: false, error: "paymentInit" };
  if (!ctx.cartId) return { ok: false, error: "emptyCart" };

  const cartItems = await db.cartItem.findMany({ where: { cartId: ctx.cartId }, select: { variantId: true, quantity: true } });
  if (!cartItems.length) return { ok: false, error: "emptyCart" };

  const accessToken = randomToken(24);
  const isOnline = input.paymentMethod !== "COD";

  let created: { id: string; number: string; totalMinor: number; transactionId: string | null; itemCount: number; productNames: string };
  try {
    created = await db.$transaction(
      async (tx) => {
        const variants = await tx.productVariant.findMany({
          where: { id: { in: cartItems.map((c) => c.variantId) } },
          include: {
            product: {
              select: {
                id: true, slug: true, status: true, sourceUrl: true,
                translations: { where: { locale: { in: ["en", "bn"] } }, select: { locale: true, name: true } },
                images: { orderBy: { position: "asc" }, take: 1, select: { url: true } },
              },
            },
          },
        });
        const byId = new Map(variants.map((v) => [v.id, v]));
        const unavailable = cartItems
          .filter((c) => {
            const v = byId.get(c.variantId);
            return !v || !v.isActive || v.product.status !== "PUBLISHED";
          })
          .map((c) => c.variantId);
        if (unavailable.length) throw new OutOfStockError(unavailable);

        const lines = cartItems.map((c) => {
          const v = byId.get(c.variantId)!;
          const name = (loc: string) => v.product.translations.find((t) => t.locale === loc)?.name ?? v.product.slug;
          return {
            variantId: v.id,
            productId: v.product.id,
            productSlug: v.product.slug,
            sku: v.sku,
            nameEn: name("en"),
            nameBn: name("bn"),
            colorNameEn: v.colorNameEn,
            colorNameBn: v.colorNameBn,
            imageUrl: v.product.images[0]?.url ?? null,
            sourceUrl: v.product.sourceUrl,
            unitPriceMinor: v.priceMinor,
            quantity: c.quantity,
            lineTotalMinor: v.priceMinor * c.quantity,
          };
        });

        // Delivery zone from the (validated) district.
        const zones = await tx.shippingZone.findMany({ where: { isActive: true } });
        const zone = resolveZone(zones, input.district);
        if (!zone) throw new Error("No delivery zone configured");

        // Coupon: evaluate, enforce per-customer limit, then claim a use atomically.
        let coupon: (CouponRule & { id: string; perCustomerLimit: number | null }) | null = null;
        if (input.couponCode) {
          coupon = await tx.coupon.findUnique({ where: { code: input.couponCode } });
          if (!coupon) throw new CouponError();
        }
        const totals = computeTotals({ lines, zone, coupon });
        if (coupon) {
          if (!totals.coupon?.ok) throw new CouponError();
          if (coupon.perCustomerLimit !== null) {
            const used = await tx.order.count({
              where: {
                couponId: coupon.id,
                status: { notIn: ["CANCELLED"] },
                OR: [{ phone: input.phone }, ...(ctx.userId ? [{ userId: ctx.userId }] : [])],
              },
            });
            if (used >= coupon.perCustomerLimit) throw new CouponError();
          }
          const claimed = await tx.$executeRaw`
            UPDATE "Coupon" SET "usedCount" = "usedCount" + 1
            WHERE "id" = ${coupon.id} AND ("usageLimit" IS NULL OR "usedCount" < "usageLimit")`;
          if (claimed !== 1) throw new CouponError();
        }

        const number = await nextOrderNumber(tx);
        const order = await tx.order.create({
          data: {
            number,
            userId: ctx.userId,
            accessTokenHash: hashToken(accessToken),
            locale: input.locale,
            status: isOnline ? "PENDING_PAYMENT" : "CONFIRMED",
            paymentMethod: input.paymentMethod,
            paymentStatus: "PENDING",
            customerName: input.fullName,
            email: input.email ?? null,
            phone: input.phone,
            division: input.division,
            district: input.district,
            upazila: input.upazila,
            line1: input.line1,
            line2: input.line2 ?? null,
            postcode: input.postcode ?? null,
            deliveryInstructions: input.deliveryInstructions ?? null,
            shippingZoneCode: zone.code,
            shippingEtaMinDays: zone.etaMinDays,
            shippingEtaMaxDays: zone.etaMaxDays,
            subtotalMinor: totals.subtotalMinor,
            discountMinor: totals.discountMinor,
            shippingMinor: totals.shippingMinor,
            totalMinor: totals.totalMinor,
            couponId: coupon?.id ?? null,
            couponCode: coupon?.code ?? null,
            idempotencyKey: input.idempotencyKey,
            reservationExpiresAt: isOnline ? new Date(Date.now() + RESERVATION_MINUTES * 60_000) : null,
            marketingConsent: input.marketingConsent,
            items: { create: lines },
            events: {
              create: {
                toStatus: isOnline ? "PENDING_PAYMENT" : "CONFIRMED",
                note: isOnline ? "Order placed; awaiting online payment" : "Order placed (cash on delivery)",
              },
            },
          },
        });

        await reserveStock(tx, lines, { orderId: order.id });

        const transactionId = newTransactionId(number);
        await tx.payment.create({
          data: { orderId: order.id, method: input.paymentMethod, amountMinor: totals.totalMinor, transactionId },
        });

        if (!isOnline) {
          await tx.$executeRaw`
            UPDATE "Product" SET "salesCount" = "salesCount" + 1
            WHERE "id" IN (SELECT DISTINCT "productId" FROM "OrderItem" WHERE "orderId" = ${order.id} AND "productId" IS NOT NULL)`;
        }

        await tx.cartItem.deleteMany({ where: { cartId: ctx.cartId!, variantId: { in: lines.map((l) => l.variantId) } } });

        if (ctx.userId) {
          if (input.saveAddress) {
            const hasDefault = await tx.address.count({ where: { userId: ctx.userId, isDefault: true } });
            await tx.address.create({
              data: {
                userId: ctx.userId, label: "Home", fullName: input.fullName, phone: input.phone,
                division: input.division, district: input.district, upazila: input.upazila,
                line1: input.line1, line2: input.line2 ?? null, postcode: input.postcode ?? null,
                isDefault: hasDefault === 0,
              },
            });
          }
          if (input.marketingConsent) {
            await tx.user.update({ where: { id: ctx.userId }, data: { marketingConsent: true, consentUpdatedAt: new Date() } });
          }
        }

        await tx.analyticsEvent.create({ data: { name: "order_placed", orderId: order.id, valueMinor: totals.totalMinor } });

        return {
          id: order.id,
          number,
          totalMinor: totals.totalMinor,
          transactionId,
          itemCount: lines.reduce((n, l) => n + l.quantity, 0),
          productNames: lines.map((l) => l.nameEn).join(", "),
        };
      },
      { timeout: 20_000, maxWait: 5_000 },
    );
  } catch (err) {
    if (err instanceof OutOfStockError) {
      await resyncCartToStock(ctx.cartId);
      return { ok: false, error: "stock", unavailable: err.variantIds };
    }
    if (err instanceof CouponError) return { ok: false, error: "coupon" };
    // A concurrent duplicate submit lost the unique-key race: return the winner.
    const dup = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey }, select: { number: true } });
    if (dup) return { ok: true, orderNumber: dup.number, accessToken: null, redirectUrl: null };
    console.error("[placeOrder] failed", err);
    return { ok: false, error: "generic" };
  }

  if (!isOnline) {
    await notifyOrder(created.id, "order_placed", { accessToken });
    return { ok: true, orderNumber: created.number, accessToken, redirectUrl: null };
  }

  // Online payment: open a provider session. Failure leaves a PENDING_PAYMENT order
  // the customer can retry or switch to COD from the order page.
  try {
    const init = await getProvider(input.paymentMethod).initiate({
      transactionId: created.transactionId!,
      amountMinor: created.totalMinor,
      orderNumber: created.number,
      locale: input.locale,
      customer: {
        name: input.fullName, email: input.email ?? null, phone: input.phone,
        address: [input.line1, input.line2, input.upazila].filter(Boolean).join(", "),
        city: input.district, postcode: input.postcode ?? null,
      },
      itemCount: created.itemCount,
      productNames: created.productNames,
      baseUrl: site.url,
    });
    return {
      ok: true,
      orderNumber: created.number,
      accessToken,
      redirectUrl: init.kind === "redirect" ? init.url : null,
    };
  } catch (err) {
    console.error("[placeOrder] payment init failed", err);
    return { ok: true, orderNumber: created.number, accessToken, redirectUrl: null };
  }
}

/** Clamp cart quantities to current stock after a failed reservation. */
async function resyncCartToStock(cartId: string | null) {
  if (!cartId) return;
  const items = await db.cartItem.findMany({
    where: { cartId },
    include: { variant: { select: { stock: true, isActive: true, product: { select: { status: true } } } } },
  });
  for (const item of items) {
    const max = item.variant.isActive && item.variant.product.status === "PUBLISHED" ? Math.min(item.variant.stock, 10) : 0;
    if (max <= 0) await db.cartItem.delete({ where: { id: item.id } });
    else if (item.quantity > max) await db.cartItem.update({ where: { id: item.id }, data: { quantity: max } });
  }
}

/** Start a fresh payment attempt for an unpaid order still inside its reservation window. */
export async function retryOnlinePayment(orderId: string): Promise<string | null> {
  const order = await db.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order || order.status !== "PENDING_PAYMENT" || order.paymentMethod === "COD") return null;
  if (!order.reservationExpiresAt || order.reservationExpiresAt < new Date() || order.stockReleased) return null;
  const transactionId = newTransactionId(order.number);
  await db.payment.create({ data: { orderId, method: order.paymentMethod, amountMinor: order.totalMinor, transactionId } });
  const init = await getProvider(order.paymentMethod).initiate({
    transactionId,
    amountMinor: order.totalMinor,
    orderNumber: order.number,
    locale: order.locale,
    customer: {
      name: order.customerName, email: order.email, phone: order.phone,
      address: [order.line1, order.line2, order.upazila].filter(Boolean).join(", "),
      city: order.district, postcode: order.postcode,
    },
    itemCount: order.items.reduce((n, i) => n + i.quantity, 0),
    productNames: order.items.map((i) => i.nameEn).join(", "),
    baseUrl: site.url,
  });
  return init.kind === "redirect" ? init.url : null;
}
