import "server-only";
import { formatBDT } from "@/lib/money";
import { site } from "@/lib/site";

export type OrderEmailData = {
  number: string;
  locale: string;
  customerName: string;
  totalMinor: number;
  paymentMethod: string;
  link: string;
  items: Array<{ nameEn: string; nameBn: string; quantity: number; lineTotalMinor: number }>;
  trackingNumber?: string | null;
  carrier?: string | null;
};

export type OrderEmailKind = "order_placed" | "payment_received" | "order_shipped" | "order_delivered" | "order_cancelled" | "request_received";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const copy = {
  en: {
    order_placed: { subject: "Order {n} confirmed", lead: "Thank you — we’ve received your order and will start preparing it." },
    payment_received: { subject: "Payment received for order {n}", lead: "Your online payment has been verified. Your order is confirmed." },
    order_shipped: { subject: "Order {n} is on its way", lead: "Your saree has been handed to our delivery partner." },
    order_delivered: { subject: "Order {n} delivered", lead: "Your order has been delivered. If anything isn’t right, you can request a return within 3 days." },
    order_cancelled: { subject: "Order {n} cancelled", lead: "Your order has been cancelled. If you paid online, any refund will be processed to the original method." },
    request_received: { subject: "We received your request for order {n}", lead: "Our team will review your request and contact you shortly." },
    view: "View your order",
    total: "Total",
    tracking: "Tracking",
  },
  bn: {
    order_placed: { subject: "অর্ডার {n} নিশ্চিত হয়েছে", lead: "ধন্যবাদ — আপনার অর্ডার পেয়েছি, প্রস্তুতি শুরু হচ্ছে।" },
    payment_received: { subject: "অর্ডার {n}-এর পেমেন্ট পাওয়া গেছে", lead: "আপনার অনলাইন পেমেন্ট যাচাই হয়েছে। অর্ডার নিশ্চিত।" },
    order_shipped: { subject: "অর্ডার {n} রওনা হয়েছে", lead: "আপনার শাড়ি ডেলিভারি পার্টনারের কাছে দেওয়া হয়েছে।" },
    order_delivered: { subject: "অর্ডার {n} ডেলিভারি সম্পন্ন", lead: "আপনার অর্ডার পৌঁছে গেছে। কোনো সমস্যা হলে ৩ দিনের মধ্যে রিটার্নের অনুরোধ করতে পারেন।" },
    order_cancelled: { subject: "অর্ডার {n} বাতিল হয়েছে", lead: "আপনার অর্ডার বাতিল হয়েছে। অনলাইনে পেমেন্ট করে থাকলে মূল মাধ্যমে টাকা ফেরত দেওয়া হবে।" },
    request_received: { subject: "অর্ডার {n}-এর অনুরোধ পেয়েছি", lead: "আমাদের টিম অনুরোধটি দেখে শিগগিরই যোগাযোগ করবে।" },
    view: "অর্ডার দেখুন",
    total: "মোট",
    tracking: "ট্র্যাকিং",
  },
} as const;

export function renderOrderEmail(kind: OrderEmailKind, d: OrderEmailData) {
  const L = d.locale === "bn" ? copy.bn : copy.en;
  const subject = `${L[kind].subject.replace("{n}", d.number)} · ${site.brand}`;
  const rows = d.items
    .map(
      (i) =>
        `<tr><td style="padding:6px 0;border-bottom:1px solid #e8e0d4">${esc(d.locale === "bn" ? i.nameBn : i.nameEn)} × ${i.quantity}</td>` +
        `<td style="padding:6px 0;border-bottom:1px solid #e8e0d4;text-align:right">${formatBDT(i.lineTotalMinor, d.locale)}</td></tr>`,
    )
    .join("");
  const tracking =
    d.trackingNumber ? `<p><strong>${L.tracking}:</strong> ${esc(d.carrier ?? "")} ${esc(d.trackingNumber)}</p>` : "";
  const html = `<!doctype html><html><body style="margin:0;background:#F5F0E8;font-family:Arial,'Noto Sans Bengali',sans-serif;color:#28221F">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
<p style="font-size:20px;letter-spacing:.2em;text-transform:uppercase;color:#541C30;margin:0 0 24px">${esc(site.brand)}</p>
<p>${esc(d.customerName)},</p><p>${L[kind].lead}</p>${tracking}
<table style="width:100%;border-collapse:collapse;margin:16px 0">${rows}
<tr><td style="padding:8px 0;font-weight:bold">${L.total}</td><td style="padding:8px 0;text-align:right;font-weight:bold">${formatBDT(d.totalMinor, d.locale)}</td></tr></table>
<p><a href="${esc(d.link)}" style="display:inline-block;background:#541C30;color:#F5F0E8;padding:12px 20px;text-decoration:none">${L.view} · ${esc(d.number)}</a></p>
</div></body></html>`;
  const text = `${d.customerName},\n\n${L[kind].lead}\n\n${d.items
    .map((i) => `${d.locale === "bn" ? i.nameBn : i.nameEn} x${i.quantity}: ${formatBDT(i.lineTotalMinor, d.locale)}`)
    .join("\n")}\n${L.total}: ${formatBDT(d.totalMinor, d.locale)}\n\n${L.view}: ${d.link}`;
  return { subject, html, text };
}

export type AdminInvoiceEmailData = {
  invoiceNumber: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string | null;
  phone: string;
  address: string[];
  paymentMethod: string;
  paymentStatus: string;
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  totalMinor: number;
  adminOrderLink: string;
  items: Array<{
    nameEn: string;
    colorNameEn: string;
    sku: string;
    quantity: number;
    unitPriceMinor: number;
    lineTotalMinor: number;
    sourceUrl: string | null;
  }>;
};

function safeProductUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function renderAdminInvoiceEmail(d: AdminInvoiceEmailData) {
  const subject = `Invoice ${d.invoiceNumber} · Order ${d.orderNumber} · ${site.brand}`;
  const rows = d.items.map((item) => {
    const name = `${item.nameEn} · ${item.colorNameEn}`;
    const url = safeProductUrl(item.sourceUrl);
    const sourceHtml = url
      ? `<br><a href="${esc(url)}" style="color:#541C30">Original supplier product ↗</a>`
      : `<br><span style="color:#777">No supplier page recorded</span>`;
    return `<tr><td style="padding:10px 6px;border-bottom:1px solid #e8e0d4">${esc(name)}<br><small>SKU ${esc(item.sku)}</small>${sourceHtml}</td>` +
      `<td style="padding:10px 6px;border-bottom:1px solid #e8e0d4;text-align:right">${item.quantity}</td>` +
      `<td style="padding:10px 6px;border-bottom:1px solid #e8e0d4;text-align:right">${formatBDT(item.unitPriceMinor)}</td>` +
      `<td style="padding:10px 6px;border-bottom:1px solid #e8e0d4;text-align:right">${formatBDT(item.lineTotalMinor)}</td></tr>`;
  }).join("");
  const addressHtml = d.address.filter(Boolean).map((line) => `<div>${esc(line)}</div>`).join("");
  const discount = d.discountMinor > 0
    ? `<tr><td colspan="3" style="padding:5px 6px;text-align:right">Discount</td><td style="padding:5px 6px;text-align:right">−${formatBDT(d.discountMinor)}</td></tr>`
    : "";
  const html = `<!doctype html><html><body style="margin:0;background:#F5F0E8;font-family:Arial,'Noto Sans Bengali',sans-serif;color:#28221F">
<div style="max-width:700px;margin:0 auto;padding:32px 24px">
<p style="font-size:20px;letter-spacing:.2em;text-transform:uppercase;color:#541C30;margin:0 0 20px">${esc(site.brand)}</p>
<h1 style="font-size:22px;margin:0 0 8px">Invoice ${esc(d.invoiceNumber)}</h1><p style="margin-top:0">Order ${esc(d.orderNumber)}</p>
<p><strong>Customer:</strong> ${esc(d.customerName)}${d.customerEmail ? ` · ${esc(d.customerEmail)}` : ""}<br><strong>Phone:</strong> ${esc(d.phone)}</p>
<p><strong>Deliver to:</strong><br>${addressHtml}</p>
<p><strong>Payment:</strong> ${esc(d.paymentMethod)} · ${esc(d.paymentStatus)}</p>
<table style="width:100%;border-collapse:collapse;margin:18px 0;font-size:14px"><thead><tr><th align="left">Item / source</th><th align="right">Qty</th><th align="right">Unit</th><th align="right">Line total</th></tr></thead><tbody>${rows}
<tr><td colspan="3" style="padding:6px;text-align:right">Subtotal</td><td style="padding:6px;text-align:right">${formatBDT(d.subtotalMinor)}</td></tr>${discount}
<tr><td colspan="3" style="padding:6px;text-align:right">Delivery</td><td style="padding:6px;text-align:right">${formatBDT(d.shippingMinor)}</td></tr>
<tr><td colspan="3" style="padding:8px 6px;text-align:right;font-weight:bold">Total</td><td style="padding:8px 6px;text-align:right;font-weight:bold">${formatBDT(d.totalMinor)}</td></tr></tbody></table>
<p><a href="${esc(d.adminOrderLink)}" style="display:inline-block;background:#541C30;color:#F5F0E8;padding:12px 20px;text-decoration:none">Open order in admin</a></p>
<p style="font-size:12px;color:#777">A PDF invoice is attached. Supplier URLs are snapshots from the time the customer placed the order.</p>
</div></body></html>`;
  const textItems = d.items.map((item) => {
    const url = safeProductUrl(item.sourceUrl);
    return `${item.nameEn} · ${item.colorNameEn} · SKU ${item.sku} · qty ${item.quantity} · ${formatBDT(item.lineTotalMinor)}${url ? `\nOriginal supplier product: ${url}` : "\nNo supplier page recorded"}`;
  }).join("\n\n");
  const text = `Invoice ${d.invoiceNumber}\nOrder ${d.orderNumber}\nCustomer: ${d.customerName}${d.customerEmail ? ` <${d.customerEmail}>` : ""}\nPhone: ${d.phone}\nDeliver to: ${d.address.filter(Boolean).join(", ")}\nPayment: ${d.paymentMethod} · ${d.paymentStatus}\n\n${textItems}\n\nSubtotal: ${formatBDT(d.subtotalMinor)}${d.discountMinor > 0 ? `\nDiscount: −${formatBDT(d.discountMinor)}` : ""}\nDelivery: ${formatBDT(d.shippingMinor)}\nTotal: ${formatBDT(d.totalMinor)}\n\nAdmin order: ${d.adminOrderLink}`;
  return { subject, html, text };
}
