"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkoutSchema, fieldErrors } from "@/lib/validation";
import { getCurrentUser } from "@/server/auth/session";
import { findCartId, loadCart } from "@/server/cart/service";
import { computeTotals, type CouponRejection } from "@/server/pricing/totals";
import { resolveZone } from "@/server/shipping/zones";
import { placeOrder } from "@/server/orders/place-order";
import { availableMethods } from "@/server/payments/registry";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { isLocale } from "@/i18n/config";

export type PreviewResult = {
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number | null;
  totalMinor: number;
  eta: { min: number; max: number } | null;
  coupon: { code: string; ok: true } | { code: string; ok: false; reason: CouponRejection | "unknown" } | null;
  count: number;
};

const previewInput = z.object({
  district: z.string().max(40).optional(),
  couponCode: z.string().trim().toUpperCase().max(40).optional(),
  locale: z.string(),
});

/** Server-computed totals for the checkout summary (same function the order uses). */
export async function previewTotalsAction(raw: z.input<typeof previewInput>): Promise<PreviewResult> {
  const input = previewInput.parse(raw);
  const locale = isLocale(input.locale) ? input.locale : "en";
  const cart = await loadCart(await findCartId(), locale);
  const lines = cart.lines.filter((l) => l.available).map((l) => ({ unitPriceMinor: l.unitPriceMinor, quantity: l.quantity }));
  const zones = await db.shippingZone.findMany({ where: { isActive: true } });
  const zone = input.district ? resolveZone(zones, input.district) : null;
  const coupon = input.couponCode ? await db.coupon.findUnique({ where: { code: input.couponCode } }) : null;
  const totals = computeTotals({ lines, zone, coupon });
  return {
    subtotalMinor: totals.subtotalMinor,
    discountMinor: totals.discountMinor,
    shippingMinor: zone ? totals.shippingMinor : null,
    totalMinor: totals.totalMinor,
    eta: zone ? { min: zone.etaMinDays, max: zone.etaMaxDays } : null,
    coupon: input.couponCode
      ? coupon
        ? totals.coupon?.ok
          ? { code: coupon.code, ok: true }
          : { code: input.couponCode, ok: false, reason: totals.coupon && !totals.coupon.ok ? totals.coupon.reason : "unknown" }
        : { code: input.couponCode, ok: false, reason: "unknown" }
      : null,
    count: cart.count,
  };
}

export type PlaceOrderState =
  | { ok: true; redirectTo: string }
  | { ok: false; error: string; fields?: Record<string, string> };

export async function placeOrderAction(raw: unknown): Promise<PlaceOrderState> {
  if (!(await rateLimit(`checkout:${await clientIp()}`, 10, 60))) return { ok: false, error: "rateLimited" };

  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "generic", fields: fieldErrors(parsed.error) };
  const input = parsed.data;

  const user = await getCurrentUser();
  const result = await placeOrder(input, {
    cartId: await findCartId(),
    userId: user?.id ?? null,
    allowedMethods: availableMethods(),
  });
  if (!result.ok) return { ok: false, error: result.error };

  // Remember guest access to this order on this device (also survives the payment-gateway round trip).
  if (result.accessToken) {
    (await cookies()).set("recent_order", `${result.orderNumber}.${result.accessToken}`, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  const orderUrl = `/${input.locale}/order/${result.orderNumber}${result.accessToken ? `?t=${encodeURIComponent(result.accessToken)}` : ""}`;
  return { ok: true, redirectTo: result.redirectUrl ?? orderUrl };
}
