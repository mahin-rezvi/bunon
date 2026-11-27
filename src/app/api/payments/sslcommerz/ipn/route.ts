import { NextResponse } from "next/server";
import { formFields, handleSslcommerzNotification } from "../handle";

export const dynamic = "force-dynamic";

/** Server-to-server Instant Payment Notification from SSLCommerz. */
export async function POST(request: Request) {
  try {
    const result = await handleSslcommerzNotification(await formFields(request));
    return NextResponse.json({ received: true, effect: result.effect });
  } catch (err) {
    console.error("[sslcommerz:ipn]", err);
    return NextResponse.json({ received: false }, { status: 500 }); // provider will retry
  }
}
