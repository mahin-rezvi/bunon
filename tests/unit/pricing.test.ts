import { describe, expect, it } from "vitest";
import { computeTotals, evaluateCoupon, shippingFee, subtotalOf, type CouponRule, type ZoneRule } from "@/server/pricing/totals";
import { resolveZone, type ZoneRecord } from "@/server/shipping/zones";

const coupon = (over: Partial<CouponRule> = {}): CouponRule => ({
  code: "TEST", type: "PERCENT", value: 10, minSubtotalMinor: 0, maxDiscountMinor: null,
  startsAt: null, endsAt: null, usageLimit: null, usedCount: 0, isActive: true, ...over,
});
const zone: ZoneRule = { code: "DHAKA", feeMinor: 8000, freeOverMinor: 1_000_000, etaMinDays: 1, etaMaxDays: 2 };

describe("subtotal", () => {
  it("sums integer lines", () => expect(subtotalOf([{ unitPriceMinor: 245000, quantity: 2 }, { unitPriceMinor: 165000, quantity: 1 }])).toBe(655000));
  it("rejects non-integer or non-positive quantities", () => {
    expect(() => subtotalOf([{ unitPriceMinor: 100, quantity: 0 }])).toThrow();
    expect(() => subtotalOf([{ unitPriceMinor: 100.5, quantity: 1 }])).toThrow();
  });
});

describe("coupons", () => {
  const now = new Date("2026-11-21T10:00:00Z");
  it("applies percent with a cap", () => {
    const r = evaluateCoupon(coupon({ value: 10, maxDiscountMinor: 150000 }), 2_000_000, now);
    expect(r).toEqual({ ok: true, code: "TEST", discountMinor: 150000, freeShipping: false });
  });
  it("never discounts more than the subtotal", () => {
    const r = evaluateCoupon(coupon({ type: "FIXED", value: 900000 }), 500000, now);
    expect(r.ok && r.discountMinor).toBe(500000);
  });
  it.each([
    [{ isActive: false }, "inactive"],
    [{ startsAt: new Date("2026-12-01") }, "not_started"],
    [{ endsAt: new Date("2026-11-01") }, "expired"],
    [{ usageLimit: 5, usedCount: 5 }, "usage_limit"],
    [{ minSubtotalMinor: 300000 }, "min_subtotal"],
  ] as const)("rejects %o as %s", (over, reason) => {
    const r = evaluateCoupon(coupon(over), 200000, now);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe(reason);
  });
});

describe("delivery", () => {
  it("charges the zone fee, waives it over the threshold or with a free-shipping coupon", () => {
    expect(shippingFee(zone, 500000, false)).toBe(8000);
    expect(shippingFee(zone, 1_000_000, false)).toBe(0);
    expect(shippingFee(zone, 500000, true)).toBe(0);
  });

  it("resolves districts to zones with a default fallback", () => {
    const base = { nameEn: "", nameBn: "", isActive: true, etaMinDays: 1, etaMaxDays: 2, freeOverMinor: null };
    const zones: ZoneRecord[] = [
      { ...base, code: "DHAKA", feeMinor: 8000, districts: ["Dhaka"], isDefault: false },
      { ...base, code: "SUBURBS", feeMinor: 12000, districts: ["Gazipur"], isDefault: false },
      { ...base, code: "REST", feeMinor: 15000, districts: [], isDefault: true },
    ];
    expect(resolveZone(zones, "Dhaka")?.code).toBe("DHAKA");
    expect(resolveZone(zones, "Gazipur")?.code).toBe("SUBURBS");
    expect(resolveZone(zones, "Sylhet")?.code).toBe("REST");
    expect(resolveZone(zones.map((z) => ({ ...z, isActive: z.code !== "DHAKA" })), "Dhaka")?.code).toBe("REST");
  });
});

describe("computeTotals", () => {
  it("keeps total = subtotal − discount + delivery (matches the DB CHECK constraint)", () => {
    const t = computeTotals({ lines: [{ unitPriceMinor: 485000, quantity: 1 }], zone, coupon: coupon({ value: 10 }) });
    expect(t).toMatchObject({ subtotalMinor: 485000, discountMinor: 48500, shippingMinor: 8000, totalMinor: 444500 });
    expect(t.totalMinor).toBe(t.subtotalMinor - t.discountMinor + t.shippingMinor);
  });
  it("evaluates free delivery against the discounted amount", () => {
    const t = computeTotals({ lines: [{ unitPriceMinor: 1_050_000, quantity: 1 }], zone, coupon: coupon({ type: "FIXED", value: 100_000 }) });
    expect(t.shippingMinor).toBe(8000); // 10,500 − 1,000 = 9,500 < 10,000 threshold
  });
  it("ignores an ineligible coupon instead of failing", () => {
    const t = computeTotals({ lines: [{ unitPriceMinor: 100000, quantity: 1 }], zone, coupon: coupon({ minSubtotalMinor: 500000 }) });
    expect(t.discountMinor).toBe(0);
    expect(t.coupon?.ok).toBe(false);
  });
});
