import "server-only";
import { and, count, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/server/db";
import type { AdminNotice } from "@/lib/admin-nav";
import { attempts, auditLogs, categories, questions, users } from "@/server/db/schema";

/** Cheap counts for the sticky header. Overview charts live in their own query. */
export async function getAdminNotices(): Promise<AdminNotice[]> {
  const [pendingRow, liveRow, brokenRow, recent] = await Promise.all([
    db
      .select({ total: count() })
      .from(users)
      .where(and(eq(users.role, "member"), eq(users.active, false))),
    db.select({ total: count() }).from(attempts).where(eq(attempts.status, "in_progress")),
    db
      .select({ total: count() })
      .from(questions)
      .innerJoin(categories, eq(categories.id, questions.categoryId))
      .where(
        and(
          eq(questions.status, "published"),
          eq(categories.section, "listening"),
          isNull(questions.audioId),
          isNull(questions.deletedAt),
        ),
      ),
    db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        target: auditLogs.target,
        createdAt: auditLogs.createdAt,
        actorName: users.name,
      })
      .from(auditLogs)
      .leftJoin(users, eq(users.id, auditLogs.actorId))
      .orderBy(desc(auditLogs.createdAt))
      .limit(5),
  ]);

  const notices: AdminNotice[] = [];
  const pending = Number(pendingRow[0]?.total ?? 0);
  const live = Number(liveRow[0]?.total ?? 0);
  const broken = Number(brokenRow[0]?.total ?? 0);
  if (pending > 0) {
    notices.push({
      id: "pending",
      title: `${pending} akun menunggu`,
      detail: "Anggota belum aktif. Periksa sebelum mereka bisa masuk.",
      href: "/admin/members?active=no&role=member",
    });
  }
  if (live > 0) {
    notices.push({
      id: "live",
      title: `${live} ujian sedang berjalan`,
      detail: "Timer server tetap berjalan meski peramban tertutup.",
      href: "/admin/results?status=in_progress",
    });
  }
  if (broken > 0) {
    notices.push({
      id: "audio",
      title: `${broken} audio soal rusak`,
      detail: "Soal mendengar terbit tanpa berkas audio.",
      href: "/admin/questions?section=listening&status=published",
    });
  }
  for (const row of recent) {
    notices.push({
      id: row.id,
      title: row.action,
      detail: `${row.actorName ?? "Sistem"} · ${row.target}`,
      href: "/admin/activity",
    });
  }
  return notices;
}
