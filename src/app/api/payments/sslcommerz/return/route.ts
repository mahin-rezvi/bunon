import { NextResponse, type NextRequest } from "next/server";
import { site } from "@/lib/site";
import { formFields, handleSslcommerzNotification, orderUrlForTransaction } from "../handle";

export const dynamic = "force-dynamic";

/**
 * The shopper's browser is sent back here (success/fail/cancel). We verify with the
 * provider ourselves, then show the order page — whose status comes from our database,
 * never from the redirect itself.
 */
export async function POST(request: NextRequest) {
  const fields = await formFields(request);
  let tranId = fields.tran_id ?? "";
  try {
    tranId = (await handleSslcommerzNotification(fields)).tranId || tranId;
  } catch (err) {
    console.error("[sslcommerz:return]", err);
  }
  return NextResponse.redirect(new URL(await orderUrlForTransaction(tranId), site.url), 303);
}

export async function GET(request: NextRequest) {
  const tranId = request.nextUrl.searchParams.get("tran_id") ?? "";
  return NextResponse.redirect(new URL(await orderUrlForTransaction(tranId), site.url), 303);
}
