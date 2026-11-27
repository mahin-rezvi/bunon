"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { addressSchema, fieldErrors } from "@/lib/validation";
import { getCurrentUser } from "@/server/auth/session";

export type AddressState = { ok: boolean; fields?: Record<string, string> } | null;

export async function addAddressAction(_prev: AddressState, form: FormData): Promise<AddressState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  const parsed = addressSchema.safeParse({ ...Object.fromEntries(form), isDefault: form.get("isDefault") === "on" });
  if (!parsed.success) return { ok: false, fields: fieldErrors(parsed.error) };
  const { isDefault, ...data } = parsed.data;
  const count = await db.address.count({ where: { userId: user.id } });
  if (count >= 10) return { ok: false, fields: { _form: "tooLong" } };
  await db.$transaction(async (tx) => {
    const makeDefault = isDefault || count === 0;
    if (makeDefault) await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    await tx.address.create({ data: { ...data, line2: data.line2 ?? null, postcode: data.postcode ?? null, userId: user.id, isDefault: makeDefault } });
  });
  revalidatePath("/[locale]/account/addresses", "page");
  return { ok: true };
}

export async function setDefaultAddressAction(form: FormData) {
  const user = await getCurrentUser();
  const id = z.string().min(1).parse(form.get("id"));
  if (!user) return;
  await db.$transaction(async (tx) => {
    const owned = await tx.address.findFirst({ where: { id, userId: user.id } });
    if (!owned) return;
    await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    await tx.address.update({ where: { id }, data: { isDefault: true } });
  });
  revalidatePath("/[locale]/account/addresses", "page");
}

export async function deleteAddressAction(form: FormData) {
  const user = await getCurrentUser();
  const id = z.string().min(1).parse(form.get("id"));
  if (!user) return;
  await db.address.deleteMany({ where: { id, userId: user.id } }); // scoped to owner
  revalidatePath("/[locale]/account/addresses", "page");
}

export async function updateConsentAction(form: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  const consent = form.get("marketingConsent") === "on";
  await db.user.update({ where: { id: user.id }, data: { marketingConsent: consent, consentUpdatedAt: new Date() } });
  revalidatePath("/[locale]/account/settings", "page");
}
