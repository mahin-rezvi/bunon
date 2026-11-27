"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { randomToken } from "@/lib/crypto";
import { fieldErrors, orderRequestSchema, trackSchema } from "@/lib/validation";
import { getViewableOrder, resolveAccessToken, trackOrder } from "@/server/orders/access";
import { createOrderRequest, switchOrderToCod, TransitionError, applyVerifiedPayment } from "@/server/orders/lifecycle";
import { retryOnlinePayment } from "@/server/orders/place-order";
import { signTestCallback, testGatewayProvider, verifyTestCallback } from "@/server/payments/providers/test-gateway";
import { clientIp, rateLimit } from "@/server/rate-limit";

async function viewable(number: string, token?: string | null) {
  return getViewableOrder(number, await resolveAccessToken(number, token));
}

export async function retryPaymentAction(form: FormData) {
  const number = String(form.get("number") ?? "");
  const token = String(form.get("t") ?? "") || null;
  const order = await viewable(number, token);
  if (!order) return;
  const url = await retryOnlinePayment(order.id).catch(() => null);
  if (url) redirect(url);
  redirect(`/${order.locale}/order/${number}${token ? `?t=${encodeURIComponent(token)}` : ""}`);
}

export async function switchToCodAction(form: FormData) {
  const number = String(form.get("number") ?? "");
  const token = String(form.get("t") ?? "") || null;
  const order = await viewable(number, token);
  if (!order) return;
  try {
    await switchOrderToCod(order.id);
  } catch (e) {
    if (!(e instanceof TransitionError)) throw e;
  }
  redirect(`/${order.locale}/order/${number}${token ? `?t=${encodeURIComponent(token)}` : ""}`);
}

export type RequestState = { ok: boolean; error?: string } | null;

export async function orderRequestAction(_prev: RequestState, form: FormData): Promise<RequestState> {
  if (!(await rateLimit(`order-request:${await clientIp()}`, 5, 600))) return { ok: false, error: "rateLimited" };
  const parsed = orderRequestSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: Object.values(fieldErrors(parsed.error))[0] ?? "required" };
  const order = await viewable(parsed.data.orderNumber, parsed.data.accessToken);
  if (!order) return { ok: false, error: "signin" };
  try {
    await createOrderRequest(order.id, parsed.data.type, parsed.data.reason);
    return { ok: true };
  } catch (e) {
    if (e instanceof TransitionError) return { ok: false, error: e.message };
    throw e;
  }
}

export type TrackState = { ok: true; order: NonNullable<Awaited<ReturnType<typeof trackOrder>>> } | { ok: false; error: string } | null;

export async function trackOrderAction(_prev: TrackState, form: FormData): Promise<TrackState> {
  if (!(await rateLimit(`track:${await clientIp()}`, 10, 300))) return { ok: false, error: "rateLimited" };
  const parsed = trackSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: Object.values(fieldErrors(parsed.error))[0] ?? "required" };
  const order = await trackOrder(parsed.data.orderNumber, parsed.data.phone);
  return order ? { ok: true, order } : { ok: false, error: "notFound" };
}

/**
 * TEST GATEWAY ONLY. Simulates the provider calling our webhook: builds a signed
 * callback and runs it through exactly the same verification + fulfilment path
 * a real provider notification uses. Unavailable when PAYMENTS_MODE=live.
 */
export async function simulateTestPaymentAction(form: FormData) {
  if (!testGatewayProvider.isAvailable()) throw new Error("Test gateway disabled");
  const transactionId = String(form.get("transactionId") ?? "");
  const outcome = form.get("outcome") === "success" ? "success" : "failure";
  const payment = await db.payment.findUnique({ where: { transactionId }, include: { order: { select: { number: true, locale: true } } } });
  if (!payment || payment.method !== "TEST_GATEWAY") throw new Error("Unknown test transaction");

  const payload = { transactionId, outcome, amountMinor: payment.amountMinor, eventId: randomToken(9) } as const;
  const signature = signTestCallback(payload);
  const verified = verifyTestCallback(payload, signature);
  if (verified) await applyVerifiedPayment("test-gateway", `test:${payload.eventId}`, verified, payload);

  redirect(`/${payment.order.locale}/order/${payment.order.number}`);
}
