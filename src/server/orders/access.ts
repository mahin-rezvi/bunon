import "server-only";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { hashToken, safeEqual } from "@/lib/crypto";
import { getCurrentUser, isStaff } from "@/server/auth/session";

export const orderDetailInclude = {
  items: true,
  shipment: true,
  events: { orderBy: { createdAt: "asc" as const } },
  requests: { orderBy: { createdAt: "desc" as const } },
  invoice: true,
  payments: { orderBy: { createdAt: "desc" as const }, take: 1 },
};

/**
 * Resolve an order the current viewer may see: the owner, staff, or a guest
 * holding the secret access token from their confirmation link/email.
 */
export async function getViewableOrder(number: string, accessToken?: string | null) {
  const order = await db.order.findUnique({ where: { number }, include: orderDetailInclude });
  if (!order) return null;
  const user = await getCurrentUser();
  if (user && (order.userId === user.id || isStaff(user))) return order;
  if (accessToken && safeEqual(hashToken(accessToken), order.accessTokenHash)) return order;
  return null;
}

/** Public tracking: order number + phone. Returns only non-sensitive status data. */
export async function trackOrder(number: string, phone: string) {
  const order = await db.order.findUnique({
    where: { number },
    select: {
      number: true, phone: true, status: true, paymentStatus: true, paymentMethod: true, placedAt: true,
      shippingEtaMinDays: true, shippingEtaMaxDays: true, district: true,
      shipment: { select: { carrier: true, trackingNumber: true, trackingUrl: true, status: true, shippedAt: true, deliveredAt: true } },
      events: { orderBy: { createdAt: "asc" }, select: { toStatus: true, createdAt: true } },
    },
  });
  if (!order || order.phone !== phone) return null;
  const { phone: _phone, ...safe } = order;
  void _phone;
  return safe;
}

/** Guest access token: explicit (from the link) or remembered on this device. */
export async function resolveAccessToken(number: string, explicit?: string | null) {
  if (explicit) return explicit;
  const remembered = (await cookies()).get("recent_order")?.value;
  if (!remembered) return null;
  const dot = remembered.indexOf(".");
  return remembered.slice(0, dot) === number ? remembered.slice(dot + 1) : null;
}
