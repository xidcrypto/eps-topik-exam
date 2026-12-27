import "server-only";
import { randomUUID } from "node:crypto";
import { redactAuditMeta } from "@/lib/admin-security";
import { db } from "@/server/db";
import { auditLogs } from "@/server/db/schema";

export async function writeAuditLog(input: {
  actorId: string | null;
  action: string;
  target: string;
  meta?: Record<string, unknown>;
}) {
  await db.insert(auditLogs).values({
    id: randomUUID(),
    actorId: input.actorId,
    action: input.action,
    target: input.target,
    meta: input.meta ? redactAuditMeta(input.meta) : undefined,
    createdAt: new Date(),
  });
}
