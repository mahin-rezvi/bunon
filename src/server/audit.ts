import "server-only";
import { db, type Tx } from "@/lib/db";
import type { Prisma } from "@generated/prisma/client";

export async function audit(
  entry: { actorId?: string | null; action: string; entity: string; entityId: string; data?: Prisma.InputJsonValue },
  tx: Tx | typeof db = db,
) {
  await tx.auditLog.create({ data: { ...entry, actorId: entry.actorId ?? null } });
}
