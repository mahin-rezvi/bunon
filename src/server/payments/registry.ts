import "server-only";
import type { PaymentMethod } from "@generated/prisma/enums";
import { codProvider } from "./providers/cod";
import { sslcommerzProvider } from "./providers/sslcommerz";
import { testGatewayProvider } from "./providers/test-gateway";
import type { PaymentProvider } from "./types";

/**
 * Direct bKash / Nagad merchant APIs are intentionally not wired up: they require
 * merchant onboarding and credentials. Both wallets are offered today through the
 * SSLCommerz hosted page. A direct adapter only needs to implement PaymentProvider.
 */
const providers: Record<PaymentMethod, PaymentProvider> = {
  COD: codProvider,
  SSLCOMMERZ: sslcommerzProvider,
  TEST_GATEWAY: testGatewayProvider,
};

export function getProvider(method: PaymentMethod): PaymentProvider {
  return providers[method];
}

export function availableMethods(): PaymentMethod[] {
  return (Object.keys(providers) as PaymentMethod[]).filter((m) => {
    try {
      return providers[m].isAvailable();
    } catch {
      return false;
    }
  });
}
