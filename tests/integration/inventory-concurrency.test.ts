/**
 * Integration test against the real PostgreSQL database (DATABASE_URL).
 * Eight shoppers try to buy the last piece at the same moment; exactly one must win.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { OutOfStockError, releaseOrderStock, reserveStock } from "@/server/inventory/service";

const run = process.env.DATABASE_URL ? describe : describe.skip;
const tag = `CONC-${Date.now()}`;
let productId = "";
let variantId = "";

run("inventory under concurrency", () => {
  beforeAll(async () => {
    const p = await db.product.create({ data: { slug: tag.toLowerCase(), sku: tag, fabric: "cotton", weave: "handloom", status: "DRAFT" } });
    const v = await db.productVariant.create({
      data: { productId: p.id, sku: `${tag}-V`, colorNameEn: "Test", colorNameBn: "টেস্ট", colorHex: "#000000", colorFamily: "black", priceMinor: 100000, stock: 1 },
    });
    productId = p.id;
    variantId = v.id;
  });

  afterAll(async () => {
    await db.inventoryMovement.deleteMany({ where: { variantId } });
    await db.product.delete({ where: { id: productId } });
    await db.$disconnect();
  });

  it("sells the last piece exactly once", async () => {
    const attempts = Array.from({ length: 8 }, (_, i) =>
      db.$transaction((tx) => reserveStock(tx, [{ variantId, quantity: 1 }], { orderId: `${tag}-order-${i}` })).then(
        () => "won" as const,
        (e) => (e instanceof OutOfStockError ? ("sold-out" as const) : Promise.reject(e)),
      ),
    );
    const results = await Promise.all(attempts);
    expect(results.filter((r) => r === "won")).toHaveLength(1);
    expect(results.filter((r) => r === "sold-out")).toHaveLength(7);
    const v = await db.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    expect(v.stock).toBe(0);
  });

  it("the database itself refuses negative stock", async () => {
    await expect(db.productVariant.update({ where: { id: variantId }, data: { stock: { decrement: 1 } } })).rejects.toThrow();
  });

  it("releases an order's stock only once, even when called repeatedly", async () => {
    const order = await db.order.create({
      data: {
        number: `${tag}-O`, accessTokenHash: "x", status: "CONFIRMED", paymentMethod: "COD", customerName: "T", phone: "01712345678",
        division: "Dhaka", district: "Dhaka", upazila: "X", line1: "Y", shippingZoneCode: "DHAKA", shippingEtaMinDays: 1, shippingEtaMaxDays: 2,
        subtotalMinor: 100000, shippingMinor: 0, totalMinor: 100000, idempotencyKey: `${tag}-key`,
        items: { create: { variantId, productSlug: "x", sku: "x", nameEn: "x", nameBn: "x", colorNameEn: "x", colorNameBn: "x", unitPriceMinor: 100000, quantity: 1, lineTotalMinor: 100000 } },
      },
    });
    const outcomes = await Promise.all([1, 2, 3].map(() => db.$transaction((tx) => releaseOrderStock(tx, order.id, "ORDER_RELEASED"))));
    expect(outcomes.filter(Boolean)).toHaveLength(1);
    expect((await db.productVariant.findUniqueOrThrow({ where: { id: variantId } })).stock).toBe(1);
    await db.order.delete({ where: { id: order.id } });
  });
});
