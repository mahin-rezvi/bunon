import "server-only";
import type { PaymentProvider } from "../types";

/** Cash on delivery: nothing to initiate; payment is marked PAID when the order is delivered. */
export const codProvider: PaymentProvider = {
  method: "COD",
  isAvailable: () => true,
  initiate: async () => ({ kind: "none" }),
};
