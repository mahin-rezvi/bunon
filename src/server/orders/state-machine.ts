/**
 * Order lifecycle. Every status change in the application goes through
 * canTransition(), so illegal jumps (e.g. DELIVERED → PROCESSING) are impossible.
 */
import type { OrderStatus } from "@generated/prisma/enums";

const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING_PAYMENT: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "RETURNED"],
  DELIVERED: ["RETURNED"],
  CANCELLED: ["REFUNDED"],
  RETURNED: ["REFUNDED"],
  REFUNDED: [],
};

export function allowedNextStatuses(from: OrderStatus): readonly OrderStatus[] {
  return TRANSITIONS[from];
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Statuses after which reserved stock must go back on the shelf. */
export function releasesStock(to: OrderStatus): boolean {
  return to === "CANCELLED" || to === "RETURNED";
}

/** Refunds only make sense when money was actually collected. */
export function refundAllowed(paymentStatus: string): boolean {
  return paymentStatus === "PAID";
}

export const RETURN_WINDOW_DAYS = 3;

export function canRequestCancellation(status: OrderStatus): boolean {
  return status === "PENDING_PAYMENT" || status === "CONFIRMED" || status === "PROCESSING";
}

export function canRequestReturn(status: OrderStatus, deliveredAt: Date | null, now: Date = new Date()): boolean {
  if (status !== "DELIVERED" || !deliveredAt) return false;
  const ms = now.getTime() - deliveredAt.getTime();
  return ms >= 0 && ms <= RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000;
}

export const ACTIVE_STATUSES: readonly OrderStatus[] = ["CONFIRMED", "PROCESSING", "SHIPPED"];
