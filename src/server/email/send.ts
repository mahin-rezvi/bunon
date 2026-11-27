import "server-only";
import { db } from "@/lib/db";
import { serverEnv } from "@/lib/env";

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  template: string;
  orderId?: string | null;
  attachments?: Array<{ filename: string; content: Uint8Array; contentType: string }>;
};

/**
 * Send through Resend's HTTP API. Every attempt is recorded in EmailDelivery.
 * Without RESEND_API_KEY the message is recorded as SKIPPED (never silently "sent").
 * Failures are logged and stored but never break the calling business operation.
 */
export async function sendEmail(msg: EmailMessage): Promise<void> {
  const record = await db.emailDelivery.create({
    data: { to: msg.to, subject: msg.subject, template: msg.template, orderId: msg.orderId ?? null, status: "QUEUED" },
  });
  const env = serverEnv();
  if (!env.RESEND_API_KEY) {
    await db.emailDelivery.update({ where: { id: record.id }, data: { status: "SKIPPED", error: "RESEND_API_KEY not configured" } });
    if (process.env.NODE_ENV !== "production") console.info(`[email:skipped] ${msg.template} → ${msg.to}: ${msg.subject}`);
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": record.id,
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [msg.to],
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
        ...(msg.attachments?.length ? {
          attachments: msg.attachments.map((file) => ({
            filename: file.filename,
            content: Buffer.from(file.content).toString("base64"),
            content_type: file.contentType,
          })),
        } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) throw new Error(body.message ?? `Resend HTTP ${res.status}`);
    await db.emailDelivery.update({ where: { id: record.id }, data: { status: "SENT", providerId: body.id ?? null, sentAt: new Date() } });
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    console.error(`[email:failed] ${msg.template} → ${msg.to}: ${error}`);
    await db.emailDelivery.update({ where: { id: record.id }, data: { status: "FAILED", error: error.slice(0, 500) } });
  }
}
