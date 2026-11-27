import "server-only";
import { serverEnv } from "@/lib/env";
import { hmacHex, safeEqual } from "@/lib/crypto";
import type { PaymentProvider, VerifiedOutcome } from "../types";

/**
 * INTERNAL TEST GATEWAY — moves no money. Exists so the complete online-payment flow
 * (redirect → provider callback → server-side signature verification → idempotent
 * fulfilment) can be exercised without merchant credentials. Disabled when PAYMENTS_MODE=live.
 */
export const testGatewayProvider: PaymentProvider = {
  method: "TEST_GATEWAY",
  isAvailable: () => {
    const env = serverEnv();
    return env.PAYMENTS_MODE === "test" && !!env.TEST_GATEWAY_SECRET && env.TEST_GATEWAY_SECRET.length >= 32;
  },
  // Internal page on this site, so a relative URL (works on any hostname, incl. previews).
  initiate: async (ctx) => ({ kind: "redirect", url: `/${ctx.locale}/checkout/test-gateway/${ctx.transactionId}` }),
};

export type TestCallbackPayload = { transactionId: string; outcome: "success" | "failure"; amountMinor: number; eventId: string };

function canonical(p: TestCallbackPayload) {
  return `${p.eventId}|${p.transactionId}|${p.outcome}|${p.amountMinor}`;
}

export function signTestCallback(p: TestCallbackPayload): string {
  return hmacHex(serverEnv().TEST_GATEWAY_SECRET!, canonical(p));
}

/** Verify the callback signature exactly as a real provider webhook would be verified. */
export function verifyTestCallback(p: TestCallbackPayload, signature: string): VerifiedOutcome | null {
  if (!testGatewayProvider.isAvailable()) return null;
  const expected = signTestCallback(p);
  if (!safeEqual(expected, signature)) return null;
  return p.outcome === "success"
    ? { status: "PAID", transactionId: p.transactionId, amountMinor: p.amountMinor, currency: "BDT", providerRef: `TEST-${p.eventId}` }
    : { status: "FAILED", transactionId: p.transactionId, reason: "Simulated failure (test gateway)" };
}
