import { NextResponse } from "next/server";
import { z } from "zod";
import { buildExportBody, exportContentType, exportExtension, type ExportFormat } from "@/lib/export";
import { requireAdmin } from "@/server/auth/session";
import {
  getQuestionAnalysis,
  getRecap,
  listAdminAttempts,
  listMembers,
  resolveDateRange,
} from "@/server/services/admin-reports";
import { writeAuditLog } from "@/server/services/audit";

export const runtime = "nodejs";

const querySchema = z.object({
  kind: z.enum(["recap", "attempts", "members", "analysis"]),
  format: z.enum(["csv", "xlsx"]).default("csv"),
  from: z.string().optional(),
  to: z.string().optional(),
  q: z.string().optional(),
  packageId: z.string().uuid().optional(),
  mode: z.enum(["simulation", "practice"]).optional(),
  result: z.enum(["pass", "fail", "all"]).optional(),
  status: z.enum(["submitted", "expired", "in_progress", "all"]).optional(),
});

export async function GET(request: Request) {
  try {
    const admin = await requireAdmin();
    const url = new URL(request.url);
    const parsed = querySchema.safeParse(Object.fromEntries(url.searchParams.entries()));
    if (!parsed.success) {
      return NextResponse.json({ error: "Parameter ekspor tidak valid." }, { status: 400 });
    }

    const format = parsed.data.format as ExportFormat;
    let headers: string[] = [];
    let rows: Array<Array<unknown>> = [];
    let sheetName = "Data";
    let filename = "export";

    if (parsed.data.kind === "recap") {
      const range = await resolveDateRange({ from: parsed.data.from, to: parsed.data.to, days: 29 });
      const recap = await getRecap(range);
      sheetName = "Rekap";
      filename = `recap-${range.startKey}_${range.endKey}`;
      headers = [
        "attempt_id",
        "user_name",
        "user_email",
        "package",
        "mode",
        "status",
        "total",
        "passed",
        "reading",
        "listening",
        "submitted_at",
      ];
      rows = recap.rows.map((r) => [
        r.id,
        r.userName,
        r.userEmail,
        r.packageTitle,
        r.mode,
        r.status,
        r.total,
        r.passed,
        r.reading,
        r.listening,
        r.submittedAt,
      ]);
    } else if (parsed.data.kind === "attempts") {
      const list = await listAdminAttempts({
        page: 1,
        pageSize: 100,
        q: parsed.data.q,
        packageId: parsed.data.packageId,
        mode: parsed.data.mode,
        result: parsed.data.result ?? "all",
        status: parsed.data.status ?? "all",
        from: parsed.data.from,
        to: parsed.data.to,
      });
      // Export full filtered set (list caps internal fetch at 500)
      const full = await listAdminAttempts({
        page: 1,
        pageSize: 500,
        q: parsed.data.q,
        packageId: parsed.data.packageId,
        mode: parsed.data.mode,
        result: parsed.data.result ?? "all",
        status: parsed.data.status ?? "all",
        from: parsed.data.from,
        to: parsed.data.to,
      });
      sheetName = "Hasil";
      filename = `attempts-${list.range.startKey}_${list.range.endKey}`;
      headers = [
        "attempt_id",
        "user_name",
        "user_email",
        "package",
        "mode",
        "status",
        "total",
        "max_total",
        "passed",
        "reading",
        "listening",
        "started_at",
        "submitted_at",
      ];
      rows = full.rows.map((r) => [
        r.id,
        r.userName,
        r.userEmail,
        r.packageTitle,
        r.mode,
        r.status,
        r.total,
        r.maxTotal,
        r.passed,
        r.reading,
        r.listening,
        r.startedAt,
        r.submittedAt,
      ]);
    } else if (parsed.data.kind === "members") {
      const list = await listMembers({ page: 1, pageSize: 100, q: parsed.data.q, role: "all", active: "all" });
      // paginate all
      const allRows = [...list.rows];
      const pages = Math.ceil(list.total / 100);
      for (let page = 2; page <= pages && page <= 50; page += 1) {
        const more = await listMembers({ page, pageSize: 100, q: parsed.data.q, role: "all", active: "all" });
        allRows.push(...more.rows);
      }
      sheetName = "Anggota";
      filename = `members`;
      headers = ["id", "name", "email", "role", "active", "attempts", "created_at"];
      rows = allRows.map((r) => [r.id, r.name, r.email, r.role, r.active, r.attemptCount, r.createdAt]);
    } else {
      const analysis = await getQuestionAnalysis({ limit: 200 });
      sheetName = "Analisis";
      filename = `question-analysis`;
      headers = [
        "question_id",
        "section",
        "category",
        "prompt",
        "appearances",
        "answered",
        "correct",
        "correct_rate_pct",
        "difficulty",
        "most_chosen",
        "most_chosen_count",
      ];
      rows = analysis.questions.map((q) => [
        q.questionId,
        q.section,
        q.categoryName,
        q.prompt,
        q.appearances,
        q.answered,
        q.correct,
        q.correctRate,
        q.difficulty,
        q.mostChosenOption?.label ?? "",
        q.mostChosenOption?.count ?? 0,
      ]);
    }

    await writeAuditLog({
      actorId: admin.id,
      action: "export.download",
      target: parsed.data.kind,
      meta: { format, rows: rows.length },
    });

    const body = buildExportBody(format, headers, rows, sheetName);
    const ext = exportExtension(format);
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": exportContentType(format),
        "Content-Disposition": `attachment; filename="${filename}.${ext}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Ekspor gagal." }, { status: 500 });
  }
}
