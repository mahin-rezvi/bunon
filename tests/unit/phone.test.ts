import { describe, expect, it } from "vitest";
import { formatBdPhone, normalizeBdPhone } from "@/lib/phone";

describe("Bangladesh phone numbers", () => {
  it.each([
    ["01712345678", "01712345678"],
    ["+8801712345678", "01712345678"],
    ["8801712345678", "01712345678"],
    ["017-1234 5678", "01712345678"],
    ["০১৭১২৩৪৫৬৭৮", "01712345678"], // Bangla digits
    ["01312345678", "01312345678"],
  ])("normalises %s", (input, expected) => expect(normalizeBdPhone(input)).toBe(expected));

  it.each(["0171234567", "01212345678", "02712345678", "+447700900000", "", "phone"])("rejects %s", (input) =>
    expect(normalizeBdPhone(input)).toBeNull(),
  );

  it("formats for display", () => expect(formatBdPhone("01712345678")).toBe("+880 1712-345678"));
});
