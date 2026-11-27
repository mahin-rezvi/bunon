import type { PaymentMethod } from "@generated/prisma/enums";

export type PaymentInitContext = {
  transactionId: string;
  amountMinor: number;
  orderNumber: string;
  locale: string;
  customer: { name: string; email: string | null; phone: string; address: string; city: string; postcode: string | null };
  itemCount: number;
  productNames: string;
  baseUrl: string;
};

export type InitResult = { kind: "redirect"; url: string } | { kind: "none" };

/** Outcome of a server-side verification with the provider (never from the browser alone). */
export type VerifiedOutcome =
  | { status: "PAID"; transactionId: string; amountMinor: number; currency: string; providerRef: string | null }
  | { status: "FAILED" | "CANCELLED"; transactionId: string; reason: string };

export interface PaymentProvider {
  readonly method: PaymentMethod;
  isAvailable(): boolean;
  initiate(ctx: PaymentInitContext): Promise<InitResult>;
}

export class PaymentConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentConfigError";
  }
}
