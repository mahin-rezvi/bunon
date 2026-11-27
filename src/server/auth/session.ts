import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { hashToken, randomToken } from "@/lib/crypto";
import type { Role } from "@generated/prisma/enums";

const SESSION_DAYS = 30;
const REFRESH_WHEN_DAYS_LEFT = 15;
const DAY_MS = 86_400_000;
const isProd = process.env.NODE_ENV === "production";
export const SESSION_COOKIE = isProd ? "__Host-sid" : "sid";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  phone: string | null;
  marketingConsent: boolean;
};

function cookieOptions(expires: Date) {
  return { httpOnly: true, secure: isProd, sameSite: "lax" as const, path: "/", expires };
}

/** Create a DB session and set the cookie. Call only from Server Actions / Route Handlers. */
export async function createSession(userId: string, userAgent?: string | null) {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY_MS);
  await db.session.create({
    data: { tokenHash: hashToken(token), userId, expiresAt, userAgent: userAgent?.slice(0, 300) ?? null },
  });
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(expiresAt));
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  jar.delete(SESSION_COOKIE);
}

/** Per-request memoised lookup of the signed-in user (null for guests). */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      expiresAt: true,
      user: { select: { id: true, email: true, name: true, role: true, phone: true, marketingConsent: true } },
    },
  });
  if (!session || session.expiresAt < new Date()) return null;
  return session.user;
});

/** Sliding expiry — call from Route Handlers (cookies are writable there). */
export async function refreshSessionIfNeeded() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return;
  const tokenHash = hashToken(token);
  const session = await db.session.findUnique({ where: { tokenHash }, select: { expiresAt: true } });
  if (!session) return;
  if (session.expiresAt.getTime() - Date.now() < REFRESH_WHEN_DAYS_LEFT * DAY_MS) {
    const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY_MS);
    await db.session.update({ where: { tokenHash }, data: { expiresAt } });
    jar.set(SESSION_COOKIE, token, cookieOptions(expiresAt));
  }
}

export async function requireUser(returnTo: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    const locale = returnTo.startsWith("/bn") ? "bn" : "en";
    redirect(`/${locale}/login?next=${encodeURIComponent(returnTo)}`);
  }
  return user;
}

export class ForbiddenError extends Error {
  constructor() {
    super("Forbidden");
    this.name = "ForbiddenError";
  }
}

/** Authorisation guard used by every admin server operation (not only the admin layout). */
export async function requireStaff(roles: Role[] = ["ADMIN", "STAFF"]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user || !roles.includes(user.role)) throw new ForbiddenError();
  return user;
}

export const isStaff = (user: SessionUser | null) => !!user && (user.role === "ADMIN" || user.role === "STAFF");

/** Page-level guard: same check as requireStaff(), but redirects instead of throwing (no error logs). */
export async function requireStaffPage(roles: Role[] = ["ADMIN", "STAFF"]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/en/login?next=/admin");
  if (!roles.includes(user.role)) redirect("/en");
  return user;
}
