import "server-only";
import { and, count, desc, eq, gte, like, lte, or, type SQL } from "drizzle-orm";
import { redactAuditMeta } from "@/lib/admin-security";
import { dayBoundsUtc } from "@/lib/datetime";
import { db } from "@/server/db";
import { auditLogs, users } from "@/server/db/schema";
import { resolveDateRange } from "@/server/services/admin-reports";

export async function listActivityLogs(input: {
  page?: number;
  pageSize?: number;
  q?: string;
  action?: string;
  from?: string | null;
  to?: string | null;
}) {
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, input.pageSize ?? 30));
  const range = await resolveDateRange({ from: input.from, to: input.to, days: 29 });
  const start = dayBoundsUtc(range.startKey, range.timeZone).start;
  const end = dayBoundsUtc(range.endKey, range.timeZone).end;

  const filters: SQL[] = [gte(auditLogs.createdAt, start), lte(auditLogs.createdAt, end)];
  if (input.action?.trim()) filters.push(like(auditLogs.action, `${input.action.trim()}%`));
  if (input.q?.trim()) {
    const term = `%${input.q.trim()}%`;
    filters.push(or(like(auditLogs.target, term), like(auditLogs.action, term), like(users.email, term), like(users.name, term))!);
  }

  const where = and(...filters);

  const [totalRow] = await db
    .select({ total: count() })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.actorId))
    .where(where);

  const rows = await db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      target: auditLogs.target,
      meta: auditLogs.meta,
      createdAt: auditLogs.createdAt,
      actorId: auditLogs.actorId,
      actorName: users.name,
      actorEmail: users.email,
    })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.actorId))
    .where(where)
    .orderBy(desc(auditLogs.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return {
    range,
    page,
    pageSize,
    total: totalRow?.total ?? 0,
    rows: rows.map((r) => ({
      id: r.id,
      action: r.action,
      target: r.target,
      meta: redactAuditMeta(r.meta),
      createdAt: r.createdAt.toISOString(),
      actor: r.actorId
        ? { id: r.actorId, name: r.actorName ?? "—", email: r.actorEmail ?? "—" }
        : null,
    })),
  };
}
