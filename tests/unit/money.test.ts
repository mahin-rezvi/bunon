import { describe, expect, it } from "vitest";
import { discountPercent, formatBDT, formatBDTAscii, minorToInput, parseTakaInput, percentOf } from "@/lib/money";

describe("money", () => {
  it("parses taka input without floating-point errors", () => {
    expect(parseTakaInput("4,850")).toBe(485000);
    expect(parseTakaInput("4850.5")).toBe(485050);
    expect(parseTakaInput("0.07")).toBe(7);
    expect(parseTakaInput("৳ 1,25,000")).toBe(12_500_000);
    expect(parseTakaInput("19.99")).toBe(1999); // 19.99 * 100 in floats is 1998.9999…
  });

  it("rejects malformed amounts", () => {
    for (const bad of ["", "abc", "-5", "1.234", "1e5", "12.3.4"]) expect(parseTakaInput(bad)).toBeNull();
  });

  it("round-trips minor units to form input", () => {
    expect(minorToInput(485000)).toBe("4850");
    expect(minorToInput(485050)).toBe("4850.50");
    expect(parseTakaInput(minorToInput(123456))).toBe(123456);
  });

  it("formats with South Asian grouping and Bangla digits", () => {
    expect(formatBDT(12_500_000, "en")).toBe("৳ 1,25,000");
    expect(formatBDT(485000, "bn")).toBe("৳ ৪,৮৫০");
    expect(formatBDT(485050, "en")).toBe("৳ 4,850.50");
    expect(formatBDTAscii(485000)).toBe("BDT 4,850");
  });

  it("computes integer percentages and discounts", () => {
    expect(percentOf(333, 10)).toBe(33); // floors to the poisha
    expect(discountPercent(520000, 460000)).toBe(11);
    expect(discountPercent(null, 460000)).toBeNull();
    expect(discountPercent(400000, 460000)).toBeNull();
  });
});
