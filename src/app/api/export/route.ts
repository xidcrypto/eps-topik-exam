import { NextResponse } from "next/server";
import { z } from "zod";
import { buildExportBody, exportContentType, exportExtension, type ExportFormat } from "@/lib/export";
import { toPdf } from "@/lib/pdf";
import { requireAdmin } from "@/server/auth/session";
import { listQuestions } from "@/server/services/content";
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
  kind: z.enum(["recap", "attempts", "members", "analysis", "questions"]),
  format: z.enum(["csv", "xlsx", "pdf"]).default("csv"),
  from: z.string().optional(),
  to: z.string().optional(),
  q: z.string().optional(),
  packageId: z.string().uuid().optional(),
  mode: z.enum(["simulation", "practice"]).optional(),
  result: z.enum(["pass", "fail", "all"]).optional(),
  status: z.enum(["submitted", "expired", "in_progress", "all"]).optional(),
  role: z.enum(["member", "admin", "all"]).optional(),
  active: z.enum(["yes", "no", "all"]).optional(),
  section: z.enum(["reading", "listening"]).optional(),
  questionStatus: z.enum(["draft", "published"]).optional(),
  trash: z.enum(["1"]).optional(),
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
      const filters = {
        q: parsed.data.q,
        packageId: parsed.data.packageId,
        mode: parsed.data.mode,
        result: parsed.data.result ?? "all" as const,
        status: parsed.data.status ?? "all" as const,
        from: parsed.data.from,
        to: parsed.data.to,
      };
      const list = await listAdminAttempts({ ...filters, page: 1, pageSize: 100 });
      const fullRows = [...list.rows];
      const pages = Math.min(50, Math.ceil(list.total / list.pageSize));
      for (let page = 2; page <= pages; page += 1) {
        const more = await listAdminAttempts({ ...filters, page, pageSize: 100 });
        fullRows.push(...more.rows);
      }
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
      rows = fullRows.map((r) => [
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
      const memberFilters = {
        q: parsed.data.q,
        role: parsed.data.role ?? "all" as const,
        active: parsed.data.active ?? "all" as const,
      };
      const list = await listMembers({ page: 1, pageSize: 100, ...memberFilters });
      // paginate all
      const allRows = [...list.rows];
      const pages = Math.ceil(list.total / 100);
      for (let page = 2; page <= pages && page <= 50; page += 1) {
        const more = await listMembers({ page, pageSize: 100, ...memberFilters });
        allRows.push(...more.rows);
      }
      sheetName = "Anggota";
      filename = `members`;
      headers = ["id", "name", "email", "role", "active", "attempts", "created_at"];
      rows = allRows.map((r) => [r.id, r.name, r.email, r.role, r.active, r.attemptCount, r.createdAt]);
    } else if (parsed.data.kind === "questions") {
      const filters = {
        q: parsed.data.q,
        section: parsed.data.section,
        status: parsed.data.questionStatus,
        trash: parsed.data.trash === "1",
        pageSize: 100,
      };
      const first = await listQuestions({ ...filters, page: 1 });
      const allRows = [...first.rows];
      const pages = Math.min(50, Math.ceil(first.total / first.pageSize));
      for (let page = 2; page <= pages; page += 1) {
        const more = await listQuestions({ ...filters, page });
        allRows.push(...more.rows);
      }
      sheetName = "Soal";
      filename = "questions";
      headers = ["id", "prompt", "category", "section", "status", "has_image", "has_audio"];
      rows = allRows.map((row) => [
        row.id,
        row.prompt,
        row.categoryName,
        row.section,
        row.status,
        row.hasImage,
        row.hasAudio,
      ]);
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

    const body = format === "pdf"
      ? Buffer.from(toPdf({ title: sheetName, headers, rows }))
      : buildExportBody(format, headers, rows, sheetName);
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
