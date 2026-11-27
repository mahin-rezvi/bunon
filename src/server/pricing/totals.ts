/**
 * Pure, deterministic order-total calculation. Used by the cart preview,
 * the checkout summary and — authoritatively — inside the order transaction.
 * All amounts are integer minor units.
 */
import { percentOf, type Minor } from "@/lib/money";

export type PricedLine = { unitPriceMinor: Minor; quantity: number };

export type CouponRule = {
  code: string;
  type: "PERCENT" | "FIXED" | "FREE_SHIPPING";
  value: number;
  minSubtotalMinor: Minor;
  maxDiscountMinor: Minor | null;
  startsAt: Date | null;
  endsAt: Date | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
};

export type ZoneRule = {
  code: string;
  feeMinor: Minor;
  freeOverMinor: Minor | null;
  etaMinDays: number;
  etaMaxDays: number;
};

export type CouponRejection = "inactive" | "not_started" | "expired" | "min_subtotal" | "usage_limit";
export type CouponEvaluation =
  | { ok: true; code: string; discountMinor: Minor; freeShipping: boolean }
  | { ok: false; code: string; reason: CouponRejection };

export function subtotalOf(lines: PricedLine[]): Minor {
  return lines.reduce((sum, l) => {
    if (!Number.isSafeInteger(l.unitPriceMinor) || !Number.isInteger(l.quantity) || l.quantity <= 0) {
      throw new Error("Invalid cart line");
    }
    return sum + l.unitPriceMinor * l.quantity;
  }, 0);
}

export function evaluateCoupon(coupon: CouponRule, subtotalMinor: Minor, now: Date = new Date()): CouponEvaluation {
  const code = coupon.code;
  if (!coupon.isActive) return { ok: false, code, reason: "inactive" };
  if (coupon.startsAt && now < coupon.startsAt) return { ok: false, code, reason: "not_started" };
  if (coupon.endsAt && now > coupon.endsAt) return { ok: false, code, reason: "expired" };
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) return { ok: false, code, reason: "usage_limit" };
  if (subtotalMinor < coupon.minSubtotalMinor) return { ok: false, code, reason: "min_subtotal" };

  let discount = 0;
  if (coupon.type === "PERCENT") discount = percentOf(subtotalMinor, coupon.value);
  else if (coupon.type === "FIXED") discount = coupon.value;
  if (coupon.maxDiscountMinor !== null) discount = Math.min(discount, coupon.maxDiscountMinor);
  discount = Math.max(0, Math.min(discount, subtotalMinor));

  return { ok: true, code, discountMinor: discount, freeShipping: coupon.type === "FREE_SHIPPING" };
}

export function shippingFee(zone: ZoneRule, merchandiseMinor: Minor, freeShipping: boolean): Minor {
  if (freeShipping) return 0;
  if (zone.freeOverMinor !== null && merchandiseMinor >= zone.freeOverMinor) return 0;
  return zone.feeMinor;
}

export type Totals = {
  subtotalMinor: Minor;
  discountMinor: Minor;
  shippingMinor: Minor;
  totalMinor: Minor;
  coupon: CouponEvaluation | null;
};

export function computeTotals(input: {
  lines: PricedLine[];
  zone: ZoneRule | null;
  coupon: CouponRule | null;
  now?: Date;
}): Totals {
  const subtotalMinor = subtotalOf(input.lines);
  const coupon = input.coupon ? evaluateCoupon(input.coupon, subtotalMinor, input.now) : null;
  const discountMinor = coupon?.ok ? coupon.discountMinor : 0;
  const shippingMinor = input.zone
    ? shippingFee(input.zone, subtotalMinor - discountMinor, coupon?.ok ? coupon.freeShipping : false)
    : 0;
  return {
    subtotalMinor,
    discountMinor,
    shippingMinor,
    totalMinor: subtotalMinor - discountMinor + shippingMinor,
    coupon,
  };
}
