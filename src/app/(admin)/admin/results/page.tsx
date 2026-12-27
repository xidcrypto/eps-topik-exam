import Link from "next/link";
import { ExportLinks } from "@/components/admin/export-links";
import { FilterBar } from "@/components/admin/data-table";
import { ResultsTable } from "@/components/admin/results-table";
import { pageMetadata } from "@/lib/seo";
import { formatInTimeZone } from "@/lib/datetime";
import { listAdminAttempts } from "@/server/services/admin-reports";

export const metadata = pageMetadata({
  title: "Hasil ujian",
  path: "/admin/results",
  index: false,
});

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminResultsPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const page = Number(first(sp.page) ?? "1") || 1;
  const q = first(sp.q) ?? "";
  const packageId = first(sp.packageId) ?? "";
  const mode = first(sp.mode);
  const result = first(sp.result) ?? "all";
  const status = first(sp.status) ?? "all";
  const sort = first(sp.sort);
  const dir = first(sp.dir) === "asc" ? "asc" : "desc";
  const data = await listAdminAttempts({
    page,
    pageSize: 20,
    q,
    packageId: packageId || undefined,
    mode: mode === "simulation" || mode === "practice" ? mode : undefined,
    result: result === "pass" || result === "fail" || result === "all" ? result : "all",
    status: status === "submitted" || status === "expired" || status === "in_progress" || status === "all" ? status : "all",
    from: first(sp.from),
    to: first(sp.to),
    sort: sort === "started" || sort === "submitted" || sort === "score" ? sort : undefined,
    dir,
  });
  const query = {
    q: q || undefined,
    packageId: packageId || undefined,
    mode: mode || undefined,
    result: result !== "all" ? result : undefined,
    status: status !== "all" ? status : undefined,
    from: data.range.startKey,
    to: data.range.endKey,
    sort: sort || undefined,
    dir: first(sp.dir) || undefined,
  };

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Hasil ujian</h1>
        <p className="text-muted-foreground">{data.total} percobaan · filter dan peringkat dari data nyata</p>
      </div>

      <FilterBar
        action="/admin/results"
        extras={
          <ExportLinks
            kind="attempts"
            params={{
              from: data.range.startKey,
              to: data.range.endKey,
              q,
              packageId,
              mode,
              result,
              status,
            }}
          />
        }
        fields={[
          { kind: "text", name: "q", label: "Cari", placeholder: "Nama, email, paket", defaultValue: q },
          {
            kind: "select",
            name: "packageId",
            label: "Paket",
            defaultValue: packageId,
            options: [{ value: "", label: "Semua" }, ...data.packageOptions.map((item) => ({ value: item.id, label: item.title }))],
          },
          {
            kind: "select",
            name: "mode",
            label: "Mode",
            defaultValue: mode ?? "",
            options: [
              { value: "", label: "Semua" },
              { value: "simulation", label: "Simulasi" },
              { value: "practice", label: "Latihan" },
            ],
          },
          {
            kind: "select",
            name: "result",
            label: "Hasil",
            defaultValue: result,
            options: [
              { value: "all", label: "Semua" },
              { value: "pass", label: "Lulus" },
              { value: "fail", label: "Tidak lulus" },
            ],
          },
          {
            kind: "select",
            name: "status",
            label: "Status",
            defaultValue: status,
            options: [
              { value: "all", label: "Selesai" },
              { value: "submitted", label: "Diserahkan" },
              { value: "expired", label: "Kedaluwarsa" },
              { value: "in_progress", label: "Berjalan" },
            ],
          },
          { kind: "date", name: "from", label: "Dari", defaultValue: data.range.startKey },
          { kind: "date", name: "to", label: "Sampai", defaultValue: data.range.endKey },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
        <ResultsTable
          rows={data.rows.map((row) => ({
            id: row.id,
            userName: row.userName,
            userEmail: row.userEmail,
            packageTitle: row.packageTitle,
            mode: row.mode,
            status: row.status,
            total: row.total,
            maxTotal: row.maxTotal,
            passed: row.passed,
            startedLabel: formatInTimeZone(row.startedAt, data.range.timeZone),
            submittedLabel: row.submittedAt ? formatInTimeZone(row.submittedAt, data.range.timeZone) : "—",
          }))}
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          query={query}
          sort={sort}
          dir={dir}
        />
        <div className="surface-card h-fit p-4">
          <h2 className="text-lg font-semibold">Peringkat simulasi</h2>
          <ol className="mt-3 space-y-2 text-sm">
            {data.ranking.length === 0 ? (
              <li className="text-muted-foreground">Belum ada skor simulasi pada filter ini.</li>
            ) : (
              data.ranking.map((row) => (
                <li key={row.attemptId} className="flex items-start justify-between gap-2 border-b border-border/60 pb-2">
                  <div>
                    <Link href={`/admin/results/${row.attemptId}`} className="font-medium hover:underline">
                      <span className="font-semibold">#{row.rank}</span> {row.userName}
                    </Link>
                    <div className="text-xs text-muted-foreground">{row.packageTitle}</div>
                  </div>
                  <div className="text-right font-semibold tabular-nums">{row.total}</div>
                </li>
              ))
            )}
          </ol>
        </div>
      </div>
    </section>
  );
}
