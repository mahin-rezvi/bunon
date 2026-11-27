import { NextResponse } from "next/server";
import { safeEqual } from "@/lib/crypto";
import { releaseExpiredReservations } from "@/server/orders/lifecycle";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Cancels unpaid online orders whose 30-minute stock hold expired and returns the stock.
 * Schedule every 5–10 minutes (e.g. Vercel Cron) with `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") ?? "";
  if (!secret || !safeEqual(auth, `Bearer ${secret}`)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const released = await releaseExpiredReservations(100);
  // Housekeeping: expired sessions and stale rate-limit buckets.
  const [sessions, buckets] = await Promise.all([
    db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
    db.rateLimitBucket.deleteMany({ where: { windowStart: { lt: new Date(Date.now() - 86_400_000) } } }),
  ]);
  return NextResponse.json({ released, expiredSessions: sessions.count, staleBuckets: buckets.count });
}
