import "server-only";
import { db, type Tx } from "@/lib/db";
import type { OrderStatus, RequestType } from "@generated/prisma/enums";
import type { Prisma } from "@generated/prisma/client";
import { audit } from "@/server/audit";
import { reacquireOrderStock, releaseOrderStock } from "@/server/inventory/service";
import type { VerifiedOutcome } from "@/server/payments/types";
import { canRequestCancellation, canRequestReturn, canTransition, refundAllowed, releasesStock } from "./state-machine";
import { notifyOrder } from "./notify";
import type { OrderEmailKind } from "@/server/email/templates";

export class TransitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TransitionError";
  }
}

const EMAIL_ON: Partial<Record<OrderStatus, OrderEmailKind>> = {
  SHIPPED: "order_shipped",
  DELIVERED: "order_delivered",
  CANCELLED: "order_cancelled",
};

async function bumpSalesCount(tx: Tx, orderId: string) {
  await tx.$executeRaw`
    UPDATE "Product" SET "salesCount" = "salesCount" + 1
    WHERE "id" IN (SELECT DISTINCT "productId" FROM "OrderItem" WHERE "orderId" = ${orderId} AND "productId" IS NOT NULL)`;
}

/**
 * The single entry point for order status changes. Uses optimistic concurrency
 * (`WHERE status = from`) so two staff members can't apply conflicting transitions.
 */
export async function transitionOrder(
  orderId: string,
  to: OrderStatus,
  opts: { actorId: string | null; note?: string; carrier?: string; trackingNumber?: string; trackingUrl?: string } = { actorId: null },
) {
  const result = await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, select: { id: true, status: true, paymentMethod: true, paymentStatus: true } });
    if (!order) throw new TransitionError("Order not found");
    if (!canTransition(order.status, to)) throw new TransitionError(`Cannot move order from ${order.status} to ${to}`);
    if (to === "REFUNDED" && !refundAllowed(order.paymentStatus)) throw new TransitionError("Only paid orders can be refunded");

    const data: Prisma.OrderUpdateManyMutationInput = { status: to };
    if (to === "DELIVERED" && order.paymentMethod === "COD") data.paymentStatus = "PAID"; // cash collected on delivery
    if (to === "REFUNDED") data.paymentStatus = "REFUNDED";
    if (to === "CANCELLED") data.reservationExpiresAt = null;

    const updated = await tx.order.updateMany({ where: { id: orderId, status: order.status }, data });
    if (updated.count !== 1) throw new TransitionError("Order was changed by someone else — reload and try again");

    if (releasesStock(to)) await releaseOrderStock(tx, orderId, to === "RETURNED" ? "RETURN" : "ORDER_RELEASED", opts.actorId);
    if (to === "CANCELLED") {
      await tx.payment.updateMany({ where: { orderId, status: "PENDING" }, data: { status: "CANCELLED" } });
    }
    if (to === "DELIVERED" && order.paymentMethod === "COD") {
      await tx.payment.updateMany({ where: { orderId, method: "COD", status: "PENDING" }, data: { status: "PAID", verifiedAt: new Date() } });
    }
    if (to === "REFUNDED") await tx.payment.updateMany({ where: { orderId, status: "PAID" }, data: { status: "REFUNDED" } });

    if (to === "SHIPPED") {
      await tx.shipment.upsert({
        where: { orderId },
        create: { orderId, status: "IN_TRANSIT", shippedAt: new Date(), carrier: opts.carrier ?? null, trackingNumber: opts.trackingNumber ?? null, trackingUrl: opts.trackingUrl ?? null },
        update: { status: "IN_TRANSIT", shippedAt: new Date(), carrier: opts.carrier ?? undefined, trackingNumber: opts.trackingNumber ?? undefined, trackingUrl: opts.trackingUrl ?? undefined },
      });
    }
    if (to === "PROCESSING") {
      await tx.shipment.upsert({ where: { orderId }, create: { orderId, status: "PACKED" }, update: { status: "PACKED" } });
    }
    if (to === "DELIVERED") {
      await tx.shipment.upsert({
        where: { orderId },
        create: { orderId, status: "DELIVERED", deliveredAt: new Date() },
        update: { status: "DELIVERED", deliveredAt: new Date() },
      });
    }
    if (to === "RETURNED") await tx.shipment.updateMany({ where: { orderId }, data: { status: "RETURNED" } });

    await tx.orderEvent.create({ data: { orderId, fromStatus: order.status, toStatus: to, note: opts.note ?? null, actorId: opts.actorId } });
    if (opts.actorId) await audit({ actorId: opts.actorId, action: "order.transition", entity: "Order", entityId: orderId, data: { from: order.status, to } }, tx);
    return { from: order.status };
  });

  const kind = EMAIL_ON[to];
  if (kind) await notifyOrder(orderId, kind);
  return result;
}

/**
 * Apply a provider outcome that has already been verified server-side.
 * Idempotent: each provider event key is processed at most once.
 */
export async function applyVerifiedPayment(provider: string, eventKey: string, outcome: VerifiedOutcome, payload: Prisma.InputJsonValue) {
  const effect = await db.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { transactionId: outcome.transactionId }, include: { order: true } });
    // INSERT … ON CONFLICT DO NOTHING: a replayed event key inserts nothing.
    const inserted = await tx.paymentEvent.createMany({
      data: [{ provider, eventKey, verified: true, payload, paymentId: payment?.id ?? null }],
      skipDuplicates: true,
    });
    if (inserted.count === 0) return "duplicate" as const;
    if (!payment) return "unknown" as const;
    if (payment.status === "PAID" || payment.status === "REFUNDED") return "already" as const;

    if (outcome.status !== "PAID") {
      await tx.payment.update({ where: { id: payment.id }, data: { status: outcome.status, failureReason: outcome.reason.slice(0, 300) } });
      if (payment.order.status === "PENDING_PAYMENT") await tx.order.update({ where: { id: payment.orderId }, data: { paymentStatus: "FAILED" } });
      return "failed" as const;
    }

    if (outcome.amountMinor !== payment.amountMinor || (outcome.currency && outcome.currency !== payment.currency)) {
      await tx.payment.update({ where: { id: payment.id }, data: { status: "FAILED", failureReason: `Amount mismatch: got ${outcome.amountMinor} ${outcome.currency}` } });
      await tx.orderEvent.create({ data: { orderId: payment.orderId, toStatus: payment.order.status, note: "Payment amount mismatch — manual review required" } });
      return "mismatch" as const;
    }

    await tx.payment.update({ where: { id: payment.id }, data: { status: "PAID", providerRef: outcome.providerRef, verifiedAt: new Date() } });
    const order = payment.order;

    if (order.status === "PENDING_PAYMENT") {
      // Normal path, or a late payment after the reservation lapsed but before cleanup.
      if (order.stockReleased && !(await reacquireOrderStock(tx, order.id))) {
        await tx.order.update({ where: { id: order.id }, data: { status: "CANCELLED", paymentStatus: "PAID", reservationExpiresAt: null } });
        await tx.orderEvent.create({ data: { orderId: order.id, fromStatus: "PENDING_PAYMENT", toStatus: "CANCELLED", note: "Paid after reservation expired and stock is gone — REFUND REQUIRED" } });
        return "late-refund" as const;
      }
      await tx.order.update({ where: { id: order.id }, data: { status: "CONFIRMED", paymentStatus: "PAID", reservationExpiresAt: null } });
      await tx.orderEvent.create({ data: { orderId: order.id, fromStatus: "PENDING_PAYMENT", toStatus: "CONFIRMED", note: `Payment verified (${provider})` } });
      await bumpSalesCount(tx, order.id);
      await tx.analyticsEvent.create({ data: { name: "payment_verified", orderId: order.id, valueMinor: payment.amountMinor } });
      return "confirmed" as const;
    }

    if (order.status === "CANCELLED") {
      // Already cancelled (expired): try to revive it, otherwise flag for refund.
      if (await reacquireOrderStock(tx, order.id)) {
        await tx.order.update({ where: { id: order.id }, data: { status: "CONFIRMED", paymentStatus: "PAID" } });
        await tx.orderEvent.create({ data: { orderId: order.id, fromStatus: "CANCELLED", toStatus: "CONFIRMED", note: "Late payment verified; stock re-reserved" } });
        await bumpSalesCount(tx, order.id);
        return "confirmed" as const;
      }
      await tx.order.update({ where: { id: order.id }, data: { paymentStatus: "PAID" } });
      await tx.orderEvent.create({ data: { orderId: order.id, toStatus: "CANCELLED", note: "Late payment on cancelled order — REFUND REQUIRED" } });
      return "late-refund" as const;
    }

    await tx.order.update({ where: { id: order.id }, data: { paymentStatus: "PAID" } });
    return "already" as const;
  });

  if (effect === "confirmed") {
    const p = await db.payment.findUnique({ where: { transactionId: outcome.transactionId }, select: { orderId: true } });
    if (p) await notifyOrder(p.orderId, "payment_received");
  }
  return effect;
}

/** Customer switches an unpaid online order to cash on delivery. */
export async function switchOrderToCod(orderId: string) {
  await db.$transaction(async (tx) => {
    const res = await tx.order.updateMany({
      where: { id: orderId, status: "PENDING_PAYMENT", paymentStatus: { not: "PAID" }, stockReleased: false },
      data: { status: "CONFIRMED", paymentMethod: "COD", paymentStatus: "PENDING", reservationExpiresAt: null },
    });
    if (res.count !== 1) throw new TransitionError("Order can no longer be switched to cash on delivery");
    await tx.payment.updateMany({ where: { orderId, status: { in: ["PENDING", "FAILED"] } }, data: { status: "CANCELLED" } });
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, select: { totalMinor: true, number: true } });
    await tx.payment.create({ data: { orderId, method: "COD", amountMinor: order.totalMinor, transactionId: `${order.number}-COD` } });
    await tx.orderEvent.create({ data: { orderId, fromStatus: "PENDING_PAYMENT", toStatus: "CONFIRMED", note: "Customer switched to cash on delivery" } });
    await bumpSalesCount(tx, orderId);
  });
  await notifyOrder(orderId, "order_placed");
}

/** Cancel unpaid online orders whose stock hold has expired. Safe to run concurrently. */
export async function releaseExpiredReservations(limit = 50): Promise<number> {
  const expired = await db.order.findMany({
    where: { status: "PENDING_PAYMENT", reservationExpiresAt: { lt: new Date() } },
    select: { id: true },
    take: limit,
  });
  let released = 0;
  for (const { id } of expired) {
    try {
      await transitionOrder(id, "CANCELLED", { actorId: null, note: "Payment not completed before the reservation expired" });
      released++;
    } catch (err) {
      if (!(err instanceof TransitionError)) console.error("[reservations] release failed", id, err);
    }
  }
  return released;
}

export async function createOrderRequest(orderId: string, type: RequestType, reason: string) {
  const order = await db.order.findUnique({ where: { id: orderId }, include: { shipment: true, requests: { where: { status: "OPEN" } } } });
  if (!order) throw new TransitionError("Order not found");
  if (order.requests.length) throw new TransitionError("open");
  const allowed =
    type === "CANCELLATION" ? canRequestCancellation(order.status) : canRequestReturn(order.status, order.shipment?.deliveredAt ?? null);
  if (!allowed) throw new TransitionError("not-allowed");
  await db.orderRequest.create({ data: { orderId, type, reason } });
  await notifyOrder(orderId, "request_received");
}
