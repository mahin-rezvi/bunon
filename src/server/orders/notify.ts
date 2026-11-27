import "server-only";
import { db } from "@/lib/db";
import { serverEnv } from "@/lib/env";
import { site } from "@/lib/site";
import { sendEmail } from "@/server/email/send";
import { ensureInvoice, renderInvoicePdf } from "@/server/invoice/pdf";
import { renderAdminInvoiceEmail, renderOrderEmail, type OrderEmailKind } from "@/server/email/templates";

/** Send customer lifecycle emails and a supplier-linked invoice to the admin. Never throws. */
export async function notifyOrder(orderId: string, kind: OrderEmailKind, opts: { accessToken?: string } = {}) {
  try {
    const order = await db.order.findUnique({
      where: { id: orderId },
      include: { items: true, shipment: true },
    });
    if (!order) return;
    const base = `${site.url}/${order.locale}`;
    const link = opts.accessToken
      ? `${base}/order/${order.number}?t=${encodeURIComponent(opts.accessToken)}`
      : order.userId
        ? `${base}/account/orders/${order.number}`
        : `${base}/track?number=${encodeURIComponent(order.number)}`;
    if (order.email) {
      const { subject, html, text } = renderOrderEmail(kind, {
        number: order.number,
        locale: order.locale,
        customerName: order.customerName,
        totalMinor: order.totalMinor,
        paymentMethod: order.paymentMethod,
        link,
        items: order.items,
        trackingNumber: order.shipment?.trackingNumber,
        carrier: order.shipment?.carrier,
      });
      try {
        await sendEmail({ to: order.email, subject, html, text, template: kind, orderId: order.id });
      } catch (err) {
        console.error(`[notify] customer ${kind} for order ${orderId} failed`, err);
      }
    }

    if (kind !== "order_placed" && kind !== "payment_received") return;
    const adminEmail = serverEnv().ADMIN_EMAIL;
    if (!adminEmail) return;
    const priorAdminEmail = await db.emailDelivery.findFirst({
      where: { orderId: order.id, template: "admin_invoice", status: { in: ["QUEUED", "SENT"] } },
      select: { id: true },
    });
    if (priorAdminEmail) return;

    const invoice = await ensureInvoice(order.id);
    const paymentMethod = order.paymentMethod === "COD"
      ? "Cash on delivery"
      : order.paymentMethod === "SSLCOMMERZ"
        ? "SSLCommerz"
        : "Test payment";
    const { subject, html, text } = renderAdminInvoiceEmail({
      invoiceNumber: invoice.number,
      orderNumber: order.number,
      customerName: order.customerName,
      customerEmail: order.email,
      phone: order.phone,
      address: [order.line1, order.line2, order.upazila, order.district, order.division, order.postcode].filter((part): part is string => !!part),
      paymentMethod,
      paymentStatus: order.paymentStatus,
      subtotalMinor: order.subtotalMinor,
      discountMinor: order.discountMinor,
      shippingMinor: order.shippingMinor,
      totalMinor: order.totalMinor,
      adminOrderLink: `${site.url}/admin/orders/${order.id}`,
      items: order.items,
    });
    const pdf = await renderInvoicePdf(order.id);
    await sendEmail({
      to: adminEmail,
      subject,
      html,
      text,
      template: "admin_invoice",
      orderId: order.id,
      attachments: [{ filename: `${invoice.number}.pdf`, content: pdf, contentType: "application/pdf" }],
    });
  } catch (err) {
    console.error(`[notify] ${kind} for order ${orderId} failed`, err);
  }
}
