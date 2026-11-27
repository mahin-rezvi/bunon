import "server-only";
import type { Tx } from "@/lib/db";
import type { InventoryReason } from "@generated/prisma/enums";

export class OutOfStockError extends Error {
  constructor(public readonly variantIds: string[]) {
    super("Insufficient stock");
    this.name = "OutOfStockError";
  }
}

/**
 * Atomically reserve stock for a set of lines inside an open transaction.
 * `UPDATE … SET stock = stock - q WHERE stock >= q` is evaluated row-by-row under
 * Postgres row locks, so two concurrent checkouts can never both take the last piece.
 * Lines are processed in id order to avoid deadlocks between concurrent orders.
 */
export async function reserveStock(
  tx: Tx,
  lines: Array<{ variantId: string; quantity: number }>,
  ctx: { orderId: string },
) {
  const failed: string[] = [];
  const sorted = [...lines].sort((a, b) => a.variantId.localeCompare(b.variantId));
  for (const line of sorted) {
    const res = await tx.productVariant.updateMany({
      where: { id: line.variantId, isActive: true, stock: { gte: line.quantity } },
      data: { stock: { decrement: line.quantity } },
    });
    if (res.count !== 1) failed.push(line.variantId);
  }
  if (failed.length) throw new OutOfStockError(failed);
  await tx.inventoryMovement.createMany({
    data: sorted.map((l) => ({ variantId: l.variantId, delta: -l.quantity, reason: "ORDER_RESERVED" as const, orderId: ctx.orderId })),
  });
}

/**
 * Return an order's stock exactly once. The `stockReleased` flag is flipped with a
 * conditional update, so retries, double clicks and racing cron jobs are harmless.
 */
export async function releaseOrderStock(
  tx: Tx,
  orderId: string,
  reason: Extract<InventoryReason, "ORDER_RELEASED" | "RETURN">,
  actorId?: string | null,
): Promise<boolean> {
  const flipped = await tx.order.updateMany({ where: { id: orderId, stockReleased: false }, data: { stockReleased: true } });
  if (flipped.count !== 1) return false;
  const items = await tx.orderItem.findMany({ where: { orderId, variantId: { not: null } }, select: { variantId: true, quantity: true } });
  for (const item of [...items].sort((a, b) => a.variantId!.localeCompare(b.variantId!))) {
    await tx.productVariant.update({ where: { id: item.variantId! }, data: { stock: { increment: item.quantity } } });
  }
  if (items.length) {
    await tx.inventoryMovement.createMany({
      data: items.map((i) => ({ variantId: i.variantId!, delta: i.quantity, reason, orderId, actorId: actorId ?? null })),
    });
  }
  return true;
}

/** Re-take stock for an order whose reservation lapsed (e.g. a late payment). */
export async function reacquireOrderStock(tx: Tx, orderId: string): Promise<boolean> {
  const items = await tx.orderItem.findMany({ where: { orderId, variantId: { not: null } }, select: { variantId: true, quantity: true } });
  try {
    await reserveStock(tx, items.map((i) => ({ variantId: i.variantId!, quantity: i.quantity })), { orderId });
  } catch (e) {
    if (e instanceof OutOfStockError) return false;
    throw e;
  }
  await tx.order.update({ where: { id: orderId }, data: { stockReleased: false } });
  return true;
}

/** Admin stock adjustment with an audit trail. Never allows the result to go negative. */
export async function adjustStock(tx: Tx, variantId: string, delta: number, actorId: string, note?: string) {
  if (!Number.isInteger(delta) || delta === 0) return;
  if (delta < 0) {
    const res = await tx.productVariant.updateMany({ where: { id: variantId, stock: { gte: -delta } }, data: { stock: { increment: delta } } });
    if (res.count !== 1) throw new OutOfStockError([variantId]);
  } else {
    await tx.productVariant.update({ where: { id: variantId }, data: { stock: { increment: delta } } });
  }
  await tx.inventoryMovement.create({
    data: { variantId, delta, reason: delta > 0 ? "RESTOCK" : "ADJUSTMENT", actorId, note: note ?? null },
  });
}
