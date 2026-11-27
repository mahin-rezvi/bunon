import { NextResponse } from "next/server";
import { z } from "zod";
import { applyVerifiedPayment } from "@/server/orders/lifecycle";
import { verifyTestCallback } from "@/server/payments/providers/test-gateway";

export const dynamic = "force-dynamic";

const body = z.object({
  payload: z.object({
    transactionId: z.string().max(60),
    outcome: z.enum(["success", "failure"]),
    amountMinor: z.number().int().nonnegative(),
    eventId: z.string().min(4).max(40),
  }),
  signature: z.string().length(64),
});

/** Signed webhook for the internal TEST gateway (disabled in live mode). Useful for curl/integration tests. */
export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const verified = verifyTestCallback(parsed.data.payload, parsed.data.signature);
  if (!verified) return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  const effect = await applyVerifiedPayment("test-gateway", `test:${parsed.data.payload.eventId}`, verified, parsed.data.payload);
  return NextResponse.json({ ok: true, effect });
}
