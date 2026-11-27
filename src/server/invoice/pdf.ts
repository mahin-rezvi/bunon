import "server-only";
import { PDFDocument, PDFName, PDFString, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { db } from "@/lib/db";
import { formatBDTAscii } from "@/lib/money";
import { site } from "@/lib/site";

/**
 * Invoice PDFs are generated on demand from the immutable order snapshot, so a
 * re-download always matches the original. The Invoice row (number + total) is the
 * permanent record. Text is Latin-only because pdf-lib has no complex-script shaping
 * for Bangla; customer-facing Bangla content lives in the web order page and emails.
 */
export async function ensureInvoice(orderId: string) {
  const existing = await db.invoice.findUnique({ where: { orderId } });
  if (existing) return existing;
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId }, select: { totalMinor: true } });
  const year = new Date().getFullYear();
  const key = `invoice-${year}`;
  return db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<Array<{ value: number }>>`
      INSERT INTO "Counter" ("key", "value") VALUES (${key}, 1)
      ON CONFLICT ("key") DO UPDATE SET "value" = "Counter"."value" + 1 RETURNING "value"`;
    const number = `INV-${year}-${String(rows[0]!.value).padStart(6, "0")}`;
    const created = await tx.invoice.createMany({ data: [{ orderId, number, totalMinor: order.totalMinor }], skipDuplicates: true });
    if (created.count === 0) return tx.invoice.findUniqueOrThrow({ where: { orderId } });
    return tx.invoice.findUniqueOrThrow({ where: { orderId } });
  });
}

/** Replace characters WinAnsi can't encode (e.g. Bangla) so PDF generation never crashes. */
function latin(text: string): string {
  return text.replace(/[^\x20-\x7E -ÿ]/g, "").replace(/\s+/g, " ").trim() || "-";
}

function safeSourceUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export async function renderInvoicePdf(orderId: string): Promise<Uint8Array> {
  const invoice = await ensureInvoice(orderId);
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });

  const pdf = await PDFDocument.create();
  pdf.setTitle(`Invoice ${invoice.number}`);
  pdf.setAuthor(site.brand);
  const page = pdf.addPage([595.28, 841.89]); // A4
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const burgundy = rgb(0x54 / 255, 0x1c / 255, 0x30 / 255);
  const ink = rgb(0x28 / 255, 0x22 / 255, 0x1f / 255);
  const muted = rgb(0.45, 0.42, 0.4);

  const text = (s: string, x: number, y: number, size = 10, font: PDFFont = regular, color = ink) =>
    page.drawText(latin(s), { x, y, size, font, color });
  const right = (s: string, xRight: number, y: number, size = 10, font: PDFFont = regular) =>
    text(s, xRight - font.widthOfTextAtSize(latin(s), size), y, size, font);
  const addExternalLink = (url: string, x: number, y: number, width: number, height: number) => {
    const annotation = pdf.context.register(pdf.context.obj({
      Type: PDFName.of("Annot"),
      Subtype: PDFName.of("Link"),
      Rect: [x, y, x + width, y + height],
      Border: [0, 0, 0],
      A: { Type: PDFName.of("Action"), S: PDFName.of("URI"), URI: PDFString.of(url) },
    }));
    page.node.addAnnot(annotation);
  };

  let y = 790;
  text(site.brand.toUpperCase(), 50, y, 20, bold, burgundy);
  right("INVOICE", 545, y, 16, bold);
  y -= 22;
  text(site.contact.address.en, 50, y, 9, regular, muted);
  right(invoice.number, 545, y, 10, bold);
  y -= 14;
  text(`${site.contact.phone}  ·  ${site.contact.email}`, 50, y, 9, regular, muted);
  right(`Issued ${invoice.issuedAt.toISOString().slice(0, 10)}`, 545, y, 9);
  y -= 14;
  right(`Order ${order.number} · placed ${order.placedAt.toISOString().slice(0, 10)}`, 545, y, 9);

  y -= 36;
  text("Bill & deliver to", 50, y, 9, bold, muted);
  text("Payment", 330, y, 9, bold, muted);
  y -= 15;
  const method = order.paymentMethod === "COD" ? "Cash on delivery" : order.paymentMethod === "SSLCOMMERZ" ? "Online (SSLCommerz)" : "Test payment (no money moved)";
  text(order.customerName, 50, y, 10, bold);
  text(method, 330, y);
  y -= 13;
  text(order.phone, 50, y);
  text(`Status: ${order.paymentStatus}`, 330, y);
  for (const line of [order.line1, order.line2, `${order.upazila}, ${order.district}`, `${order.division} Division${order.postcode ? ` ${order.postcode}` : ""}`]) {
    if (!line) continue;
    y -= 13;
    text(line, 50, y);
  }

  y -= 34;
  page.drawRectangle({ x: 50, y: y - 6, width: 495, height: 22, color: rgb(0.96, 0.94, 0.91) });
  text("Item", 58, y, 9, bold);
  text("SKU", 300, y, 9, bold);
  right("Qty", 400, y, 9, bold);
  right("Unit", 470, y, 9, bold);
  right("Total", 540, y, 9, bold);
  y -= 24;
  for (const item of order.items) {
    const name = latin(`${item.nameEn} — ${item.colorNameEn}`);
    text(name.length > 48 ? `${name.slice(0, 47)}…` : name, 58, y, 9);
    text(item.sku, 300, y, 9);
    right(String(item.quantity), 400, y, 9);
    right(formatBDTAscii(item.unitPriceMinor), 470, y, 9);
    right(formatBDTAscii(item.lineTotalMinor), 540, y, 9);
    y -= 18;
    const sourceUrl = safeSourceUrl(item.sourceUrl);
    if (sourceUrl) {
      const label = `Original product page: ${new URL(sourceUrl).hostname}`;
      const labelWidth = regular.widthOfTextAtSize(latin(label), 7);
      text(label, 58, y, 7, regular, burgundy);
      addExternalLink(sourceUrl, 58, y - 2, labelWidth, 10);
      y -= 13;
    }
    if (y < 160) break; // single-page invoice; very large orders should paginate
  }

  y -= 8;
  page.drawLine({ start: { x: 330, y: y + 8 }, end: { x: 545, y: y + 8 }, thickness: 0.5, color: muted });
  const totals: Array<[string, number, boolean]> = [
    ["Subtotal", order.subtotalMinor, false],
    [`Discount${order.couponCode ? ` (${order.couponCode})` : ""}`, -order.discountMinor, false],
    ["Delivery", order.shippingMinor, false],
    ["Total", order.totalMinor, true],
  ];
  for (const [label, amount, strong] of totals) {
    if (label.startsWith("Discount") && amount === 0) continue;
    y -= 6;
    text(label, 340, y, strong ? 11 : 9, strong ? bold : regular);
    right(amount < 0 ? `- ${formatBDTAscii(-amount)}` : formatBDTAscii(amount), 540, y, strong ? 11 : 9, strong ? bold : regular);
    y -= 12;
  }

  text("Amounts in Bangladeshi Taka (BDT). Thank you for supporting handloom textiles.", 50, 70, 8, regular, muted);
  if (site.demoMode) text("DEMONSTRATION STORE — this invoice is sample output, not a tax document.", 50, 56, 8, bold, burgundy);

  return pdf.save();
}
