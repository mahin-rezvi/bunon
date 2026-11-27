"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireStaff } from "@/server/auth/session";
import { audit } from "@/server/audit";
import { transitionOrder, TransitionError } from "@/server/orders/lifecycle";
import { canTransition } from "@/server/orders/state-machine";

export type AdminResult = { ok: boolean; message?: string } | null;

const transitionInput = z.object({
  orderId: z.string().min(1),
  to: z.enum(["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED", "REFUNDED"]),
  note: z.string().trim().max(500).optional(),
  carrier: z.string().trim().max(60).optional(),
  trackingNumber: z.string().trim().max(80).optional(),
  trackingUrl: z.union([z.url().max(300), z.literal("")]).optional(),
});

export async function transitionOrderAction(_prev: AdminResult, form: FormData): Promise<AdminResult> {
  const staff = await requireStaff();
  const parsed = transitionInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message };
  const { orderId, to, note, carrier, trackingNumber, trackingUrl } = parsed.data;
  if (to === "REFUNDED" && staff.role !== "ADMIN") return { ok: false, message: "Only admins can mark refunds" };
  try {
    await transitionOrder(orderId, to, { actorId: staff.id, note: note || undefined, carrier: carrier || undefined, trackingNumber: trackingNumber || undefined, trackingUrl: trackingUrl || undefined });
  } catch (e) {
    if (e instanceof TransitionError) return { ok: false, message: e.message };
    throw e;
  }
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: true, message: `Order moved to ${to}` };
}

const resolveInput = z.object({
  requestId: z.string().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
  resolutionNote: z.string().trim().max(500).optional(),
});

/** Approving a cancellation cancels the order (releasing stock); approving a return awaits the parcel. */
export async function resolveRequestAction(form: FormData) {
  const staff = await requireStaff();
  const { requestId, decision, resolutionNote } = resolveInput.parse(Object.fromEntries(form));
  const req = await db.orderRequest.findUniqueOrThrow({ where: { id: requestId }, include: { order: { select: { id: true, status: true } } } });
  if (req.status !== "OPEN") return;
  if (decision === "APPROVED" && req.type === "CANCELLATION" && canTransition(req.order.status, "CANCELLED")) {
    await transitionOrder(req.order.id, "CANCELLED", { actorId: staff.id, note: `Cancellation request approved${resolutionNote ? `: ${resolutionNote}` : ""}` });
  }
  await db.orderRequest.update({
    where: { id: requestId },
    data: { status: decision === "APPROVED" && req.type === "CANCELLATION" ? "COMPLETED" : decision, resolutionNote: resolutionNote ?? null },
  });
  await audit({ actorId: staff.id, action: `request.${decision.toLowerCase()}`, entity: "OrderRequest", entityId: requestId });
  revalidatePath("/admin/requests");
  revalidatePath(`/admin/orders/${req.order.id}`);
}

export async function completeRequestAction(form: FormData) {
  const staff = await requireStaff();
  const id = z.string().min(1).parse(form.get("requestId"));
  await db.orderRequest.updateMany({ where: { id, status: "APPROVED" }, data: { status: "COMPLETED" } });
  await audit({ actorId: staff.id, action: "request.completed", entity: "OrderRequest", entityId: id });
  revalidatePath("/admin/requests");
}
