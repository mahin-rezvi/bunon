/**
 * Shared input schemas. Server Actions always re-validate with these — client-side
 * checks are a convenience, never a trust boundary. Error messages are message keys
 * resolved against the dictionary's `validation` section.
 */
import { z } from "zod";
import { isValidDivisionDistrict } from "./bd-geo";
import { normalizeBdPhone } from "./phone";

const trimmed = (min: number, max: number) => z.string().trim().min(min, "required").max(max, "tooLong");
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, "tooLong")
    .optional()
    .transform((v) => (v ? v : undefined));

export const bdPhone = z
  .string()
  .transform((v, ctx) => {
    const n = normalizeBdPhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "invalidPhone" });
      return z.NEVER;
    }
    return n;
  });

const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .max(200, "tooLong")
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => v === undefined || z.email().safeParse(v).success, "invalidEmail");

export const addressFields = {
  fullName: trimmed(2, 100),
  phone: bdPhone,
  division: trimmed(2, 40),
  district: trimmed(2, 40),
  upazila: trimmed(2, 80),
  line1: trimmed(5, 200),
  line2: optionalText(200),
  postcode: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => v === undefined || /^\d{4}$/.test(v), "invalidPostcode"),
};

const divisionDistrictValid = (v: { division: string; district: string }) => isValidDivisionDistrict(v.division, v.district);

export const checkoutSchema = z
  .object({
    idempotencyKey: z.uuid(),
    locale: z.enum(["en", "bn"]),
    ...addressFields,
    email: optionalEmail,
    deliveryInstructions: optionalText(300),
    paymentMethod: z.enum(["COD", "SSLCOMMERZ", "TEST_GATEWAY"]),
    couponCode: z
      .string()
      .trim()
      .toUpperCase()
      .max(40)
      .optional()
      .transform((v) => (v ? v : undefined)),
    marketingConsent: z.boolean().default(false),
    saveAddress: z.boolean().default(false),
  })
  .refine(divisionDistrictValid, { message: "invalidDistrict", path: ["district"] })
  .refine((v) => v.paymentMethod === "COD" || !!v.email, { message: "emailForOnline", path: ["email"] });

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const addressSchema = z
  .object({ label: trimmed(1, 40), ...addressFields, isDefault: z.boolean().default(false) })
  .refine(divisionDistrictValid, { message: "invalidDistrict", path: ["district"] });

export const registerSchema = z.object({
  name: trimmed(2, 100),
  email: z.string().trim().toLowerCase().pipe(z.email("invalidEmail")).pipe(z.string().max(200)),
  phone: z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (!v || !v.trim()) return undefined;
      const n = normalizeBdPhone(v);
      if (!n) {
        ctx.addIssue({ code: "custom", message: "invalidPhone" });
        return z.NEVER;
      }
      return n;
    }),
  password: z.string().min(10, "passwordShort").max(200, "tooLong"),
  marketingConsent: z.boolean().default(false),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("invalidEmail")),
  password: z.string().min(1, "required").max(200),
});

export const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1, "required").max(5),
  title: optionalText(120),
  body: trimmed(10, 2000),
});

export const orderRequestSchema = z.object({
  orderNumber: z.string().min(3).max(40),
  type: z.enum(["CANCELLATION", "RETURN", "EXCHANGE"]),
  reason: trimmed(5, 1000),
  accessToken: z.string().max(200).optional(),
});

export const trackSchema = z.object({
  orderNumber: z.string().trim().toUpperCase().min(3, "required").max(40),
  phone: bdPhone,
});

/** Flatten Zod issues to { field: messageKey } for form display. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
