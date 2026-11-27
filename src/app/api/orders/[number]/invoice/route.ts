import { NextResponse, type NextRequest } from "next/server";
import { getViewableOrder, resolveAccessToken } from "@/server/orders/access";
import { renderInvoicePdf } from "@/server/invoice/pdf";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const token = await resolveAccessToken(number, request.nextUrl.searchParams.get("t"));
  const order = await getViewableOrder(number, token);
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if ((order.status === "PENDING_PAYMENT" || order.status === "CANCELLED") && order.paymentStatus !== "PAID") {
    return NextResponse.json({ error: "Invoice is available once the order is confirmed" }, { status: 409 });
  }
  const pdf = await renderInvoicePdf(order.id);
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="invoice-${order.number}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
