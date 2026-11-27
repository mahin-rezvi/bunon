import { describe, expect, it } from "vitest";
import { checkoutSchema, fieldErrors } from "@/lib/validation";

const valid = {
  idempotencyKey: "4b7f0c2e-8d7a-4f3e-9a51-2c6f1d3b9e10",
  locale: "en",
  fullName: "Test Customer",
  phone: "+880 1712-345678",
  division: "Dhaka",
  district: "Gazipur",
  upazila: "Tongi",
  line1: "House 1, Road 2",
  paymentMethod: "COD",
};

describe("checkout validation", () => {
  it("accepts a valid guest COD checkout and normalises the phone", () => {
    const r = checkoutSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.phone).toBe("01712345678");
  });

  it("rejects a district outside the chosen division", () => {
    const r = checkoutSchema.safeParse({ ...valid, district: "Sylhet" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).district).toBe("invalidDistrict");
  });

  it("requires an email for online payment receipts", () => {
    const r = checkoutSchema.safeParse({ ...valid, paymentMethod: "SSLCOMMERZ" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).email).toBe("emailForOnline");
  });

  it("ignores client-sent prices or totals entirely", () => {
    const r = checkoutSchema.safeParse({ ...valid, totalMinor: 1, priceMinor: 1 });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).not.toHaveProperty("totalMinor");
  });

  it("rejects an invalid phone and postcode", () => {
    const r = checkoutSchema.safeParse({ ...valid, phone: "12345", postcode: "12" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error)).toMatchObject({ phone: "invalidPhone", postcode: "invalidPostcode" });
  });
});
