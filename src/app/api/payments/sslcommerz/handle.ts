import "server-only";
import { db } from "@/lib/db";
import { applyVerifiedPayment } from "@/server/orders/lifecycle";
import { validateSslcommerz } from "@/server/payments/providers/sslcommerz";

/**
 * Shared handling for SSLCommerz IPN and browser-return posts. The posted fields are
 * never trusted directly: a val_id is re-validated server-to-server, and only the
 * validator's answer can mark a payment as paid.
 */
export async function handleSslcommerzNotification(fields: Record<string, string>) {
  const tranId = fields.tran_id ?? "";
  const valId = fields.val_id ?? "";
  const status = (fields.status ?? "").toUpperCase();

  if (valId) {
    const verified = await validateSslcommerz(valId);
    if (verified) {
      if (tranId && verified.transactionId !== tranId) return { tranId, effect: "mismatch" as const };
      const effect = await applyVerifiedPayment("sslcommerz", `ssl:${valId}:${verified.status}`, verified, fields);
      return { tranId: verified.transactionId, effect };
    }
  }

  if (tranId && (status === "FAILED" || status === "CANCELLED" || status === "UNATTEMPTED" || status === "EXPIRED")) {
    // A failure notice can't be validated, but it can only ever move an unpaid payment to FAILED.
    const effect = await applyVerifiedPayment(
      "sslcommerz",
      `ssl:${tranId}:${status}`,
      { status: status === "CANCELLED" ? "CANCELLED" : "FAILED", transactionId: tranId, reason: `SSLCommerz ${status}` },
      fields,
    );
    return { tranId, effect };
  }
  return { tranId, effect: "ignored" as const };
}

export async function orderUrlForTransaction(tranId: string) {
  const payment = tranId ? await db.payment.findUnique({ where: { transactionId: tranId }, select: { order: { select: { number: true, locale: true } } } }) : null;
  return payment ? `/${payment.order.locale}/order/${payment.order.number}` : "/en/track";
}

export async function formFields(request: Request): Promise<Record<string, string>> {
  const form = await request.formData().catch(() => null);
  const out: Record<string, string> = {};
  form?.forEach((v, k) => {
    if (typeof v === "string") out[k] = v.slice(0, 500);
  });
  return out;
}
