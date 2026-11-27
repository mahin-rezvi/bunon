import "server-only";
import { serverEnv } from "@/lib/env";
import { minorToInput, parseTakaInput } from "@/lib/money";
import { PaymentConfigError, type PaymentProvider, type VerifiedOutcome } from "../types";

/**
 * SSLCommerz hosted checkout (v4). Customers can pay by card, bKash, Nagad, Rocket
 * and internet banking on the SSLCommerz page.
 *
 * Trust model: browser redirects and IPN posts are treated as *hints*. Every outcome
 * is confirmed server-to-server with the Order Validation API before an order is paid.
 * Requires merchant (or sandbox) credentials: https://developer.sslcommerz.com/
 */
function config() {
  const env = serverEnv();
  if (!env.SSLCOMMERZ_STORE_ID || !env.SSLCOMMERZ_STORE_PASSWORD) {
    throw new PaymentConfigError("SSLCommerz credentials are not configured");
  }
  const sandbox = env.SSLCOMMERZ_SANDBOX !== "false";
  if (!sandbox && env.PAYMENTS_MODE !== "live") throw new PaymentConfigError("Live SSLCommerz requires PAYMENTS_MODE=live");
  return {
    storeId: env.SSLCOMMERZ_STORE_ID,
    storePassword: env.SSLCOMMERZ_STORE_PASSWORD,
    base: sandbox ? "https://sandbox.sslcommerz.com" : "https://securepay.sslcommerz.com",
  };
}

export const sslcommerzProvider: PaymentProvider = {
  method: "SSLCOMMERZ",
  isAvailable: () => {
    const env = serverEnv();
    return !!env.SSLCOMMERZ_STORE_ID && !!env.SSLCOMMERZ_STORE_PASSWORD;
  },
  async initiate(ctx) {
    const c = config();
    const cb = `${ctx.baseUrl}/api/payments/sslcommerz`;
    const form = new URLSearchParams({
      store_id: c.storeId,
      store_passwd: c.storePassword,
      total_amount: minorToInput(ctx.amountMinor),
      currency: "BDT",
      tran_id: ctx.transactionId,
      success_url: `${cb}/return?outcome=success`,
      fail_url: `${cb}/return?outcome=fail`,
      cancel_url: `${cb}/return?outcome=cancel`,
      ipn_url: `${cb}/ipn`,
      cus_name: ctx.customer.name,
      cus_email: ctx.customer.email ?? "noemail@example.com",
      cus_add1: ctx.customer.address.slice(0, 200),
      cus_city: ctx.customer.city,
      cus_postcode: ctx.customer.postcode ?? "0000",
      cus_country: "Bangladesh",
      cus_phone: ctx.customer.phone,
      shipping_method: "Courier",
      ship_name: ctx.customer.name,
      ship_add1: ctx.customer.address.slice(0, 200),
      ship_city: ctx.customer.city,
      ship_postcode: ctx.customer.postcode ?? "0000",
      ship_country: "Bangladesh",
      num_of_item: String(ctx.itemCount),
      product_name: ctx.productNames.slice(0, 250),
      product_category: "Saree",
      product_profile: "physical-goods",
      value_a: ctx.locale,
    });
    const res = await fetch(`${c.base}/gwprocess/v4/api.php`, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(15_000),
    });
    const data = (await res.json().catch(() => null)) as { status?: string; GatewayPageURL?: string; failedreason?: string } | null;
    if (!res.ok || data?.status !== "SUCCESS" || !data.GatewayPageURL) {
      throw new PaymentConfigError(`SSLCommerz session failed: ${data?.failedreason ?? res.status}`);
    }
    return { kind: "redirect", url: data.GatewayPageURL };
  },
};

/** Confirm a transaction via SSLCommerz's Order Validation API (server-to-server). */
export async function validateSslcommerz(valId: string): Promise<VerifiedOutcome | null> {
  const c = config();
  const url = new URL(`${c.base}/validator/api/validationserverAPI.php`);
  url.search = new URLSearchParams({ val_id: valId, store_id: c.storeId, store_passwd: c.storePassword, v: "1", format: "json" }).toString();
  const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) return null;
  const data = (await res.json().catch(() => null)) as
    | { status?: string; tran_id?: string; amount?: string; currency?: string; bank_tran_id?: string }
    | null;
  if (!data?.tran_id) return null;
  if (data.status === "VALID" || data.status === "VALIDATED") {
    const amountMinor = parseTakaInput(data.amount ?? "");
    if (amountMinor === null) return null;
    return { status: "PAID", transactionId: data.tran_id, amountMinor, currency: data.currency ?? "", providerRef: data.bank_tran_id ?? valId };
  }
  return { status: "FAILED", transactionId: data.tran_id, reason: `SSLCommerz status ${data.status ?? "unknown"}` };
}
