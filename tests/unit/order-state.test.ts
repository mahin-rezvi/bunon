import { describe, expect, it } from "vitest";
import { canRequestCancellation, canRequestReturn, canTransition, refundAllowed, releasesStock } from "@/server/orders/state-machine";

describe("order state machine", () => {
  it("allows the normal fulfilment path", () => {
    expect(canTransition("PENDING_PAYMENT", "CONFIRMED")).toBe(true);
    expect(canTransition("CONFIRMED", "PROCESSING")).toBe(true);
    expect(canTransition("PROCESSING", "SHIPPED")).toBe(true);
    expect(canTransition("SHIPPED", "DELIVERED")).toBe(true);
    expect(canTransition("DELIVERED", "RETURNED")).toBe(true);
    expect(canTransition("RETURNED", "REFUNDED")).toBe(true);
  });

  it("blocks illegal jumps and terminal-state changes", () => {
    expect(canTransition("DELIVERED", "PROCESSING")).toBe(false);
    expect(canTransition("PENDING_PAYMENT", "SHIPPED")).toBe(false);
    expect(canTransition("SHIPPED", "CANCELLED")).toBe(false);
    expect(canTransition("REFUNDED", "CONFIRMED")).toBe(false);
    expect(canTransition("CANCELLED", "CONFIRMED")).toBe(false);
  });

  it("returns stock only when goods come back or never leave", () => {
    expect(releasesStock("CANCELLED")).toBe(true);
    expect(releasesStock("RETURNED")).toBe(true);
    expect(releasesStock("SHIPPED")).toBe(false);
  });

  it("only refunds money that was collected", () => {
    expect(refundAllowed("PAID")).toBe(true);
    expect(refundAllowed("PENDING")).toBe(false);
  });

  it("enforces the 3-day return window", () => {
    const delivered = new Date("2026-11-10T10:00:00Z");
    expect(canRequestReturn("DELIVERED", delivered, new Date("2026-11-12T10:00:00Z"))).toBe(true);
    expect(canRequestReturn("DELIVERED", delivered, new Date("2026-11-14T10:00:01Z"))).toBe(false);
    expect(canRequestReturn("SHIPPED", delivered, new Date("2026-11-11T10:00:00Z"))).toBe(false);
    expect(canRequestCancellation("PROCESSING")).toBe(true);
    expect(canRequestCancellation("SHIPPED")).toBe(false);
  });
});
