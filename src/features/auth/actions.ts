"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { fieldErrors, loginSchema, registerSchema } from "@/lib/validation";
import { burnPasswordCheck, hashPassword, verifyPassword } from "@/server/auth/password";
import { createSession, destroySession } from "@/server/auth/session";
import { mergeGuestCartInto } from "@/server/cart/service";
import { clientIp, rateLimit } from "@/server/rate-limit";

export type AuthState = { error?: string; fields?: Record<string, string>; values?: Record<string, string> } | null;

/** Only allow same-site relative redirects (prevents open-redirect abuse via ?next=). */
function safeNext(next: FormDataEntryValue | null, locale: string): string {
  const v = typeof next === "string" ? next : "";
  return v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : `/${locale}/account`;
}

function localeOf(form: FormData) {
  return form.get("locale") === "bn" ? "bn" : "en";
}

export async function loginAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const locale = localeOf(form);
  const email = String(form.get("email") ?? "");
  const ip = await clientIp();
  if (!(await rateLimit(`login:ip:${ip}`, 20, 600)) || !(await rateLimit(`login:email:${email.toLowerCase()}`, 8, 600))) {
    return { error: "rateLimited", values: { email } };
  }
  const parsed = loginSchema.safeParse({ email, password: form.get("password") });
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values: { email } };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (!user) {
    await burnPasswordCheck(parsed.data.password);
    return { error: "invalid", values: { email } };
  }
  if (!(await verifyPassword(parsed.data.password, user.passwordHash))) return { error: "invalid", values: { email } };

  await createSession(user.id, (await headers()).get("user-agent"));
  await mergeGuestCartInto(user.id);
  const next = safeNext(form.get("next"), locale);
  redirect(user.role !== "CUSTOMER" && next.endsWith("/account") ? "/admin" : next);
}

export async function registerAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const locale = localeOf(form);
  if (!(await rateLimit(`register:${await clientIp()}`, 5, 3600))) return { error: "rateLimited" };
  const values = { name: String(form.get("name") ?? ""), email: String(form.get("email") ?? ""), phone: String(form.get("phone") ?? "") };
  const parsed = registerSchema.safeParse({
    ...values,
    password: form.get("password"),
    marketingConsent: form.get("marketingConsent") === "on",
  });
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values };

  const existing = await db.user.findUnique({ where: { email: parsed.data.email }, select: { id: true } });
  if (existing) return { error: "emailTaken", values };

  const user = await db.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone ?? null,
      passwordHash: await hashPassword(parsed.data.password),
      marketingConsent: parsed.data.marketingConsent,
      consentUpdatedAt: parsed.data.marketingConsent ? new Date() : null,
    },
  });
  // Note: earlier guest orders are deliberately NOT auto-linked by email — without email
  // verification that would let anyone claim another person's order history.
  await createSession(user.id, (await headers()).get("user-agent"));
  await mergeGuestCartInto(user.id);
  redirect(safeNext(form.get("next"), locale));
}

export async function logoutAction(form: FormData) {
  await destroySession();
  redirect(`/${localeOf(form)}`);
}
