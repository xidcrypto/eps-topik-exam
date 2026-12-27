import { DateRangeFilter } from "@/components/admin/date-range-filter";
import { ExportLinks } from "@/components/admin/export-links";
import { Badge } from "@/components/ui/badge";
import { pageMetadata } from "@/lib/seo";
import { formatInTimeZone } from "@/lib/datetime";
import { getRecap, resolveDateRange } from "@/server/services/admin-reports";

export const metadata = pageMetadata({
  title: "Rekap",
  path: "/admin/recap",
  index: false,
});

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function StatTable({
  title,
  rows,
}: {
  title: string;
  rows: Array<{
    label: string;
    attempts: number;
    averageScore: number | null;
    passRate: number | null;
    avgReading: number | null;
    avgListening: number | null;
  }>;
}) {
  return (
    <div className="surface-card overflow-x-auto p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      <table className="mt-4 w-full min-w-[36rem] text-left text-sm">
        <thead>
          <tr className="border-b border-border text-muted-foreground">
            <th className="py-2 pr-3 font-medium">Grup</th>
            <th className="py-2 pr-3 font-medium">Percobaan</th>
            <th className="py-2 pr-3 font-medium">Rata skor</th>
            <th className="py-2 pr-3 font-medium">Lulus %</th>
            <th className="py-2 pr-3 font-medium">Baca</th>
            <th className="py-2 font-medium">Dengar</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={6} className="py-6 text-muted-foreground">
                Belum ada data pada rentang ini.
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.label} className="border-b border-border/70">
                <td className="py-2 pr-3 font-medium">{row.label}</td>
                <td className="py-2 pr-3">{row.attempts}</td>
                <td className="py-2 pr-3">{row.averageScore ?? "—"}</td>
                <td className="py-2 pr-3">{row.passRate != null ? `${row.passRate}%` : "—"}</td>
                <td className="py-2 pr-3">{row.avgReading ?? "—"}</td>
                <td className="py-2">{row.avgListening ?? "—"}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default async function AdminRecapPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const range = await resolveDateRange({ from: first(sp.from), to: first(sp.to), days: 29 });
  const recap = await getRecap(range);

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <Badge tone="primary">Rekap</Badge>
        <h1 className="text-3xl font-bold tracking-tight">Rekap harian & paket</h1>
        <p className="text-muted-foreground">
          {recap.totalAttempts} percobaan selesai · zona {range.timeZone} ·{" "}
          {formatInTimeZone(new Date(), range.timeZone)}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <DateRangeFilter action="/admin/recap" from={range.startKey} to={range.endKey} />
        <ExportLinks kind="recap" params={{ from: range.startKey, to: range.endKey }} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <StatTable title="Per paket" rows={recap.byPackage} />
        <StatTable title="Per mode" rows={recap.byMode} />
      </div>
      <StatTable title="Per hari" rows={recap.byDay} />

      <div className="surface-card overflow-x-auto p-5">
        <h2 className="text-lg font-semibold">Detail (maks. 500 baris)</h2>
        <table className="mt-4 w-full min-w-[48rem] text-left text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th className="py-2 pr-3 font-medium">Anggota</th>
              <th className="py-2 pr-3 font-medium">Paket</th>
              <th className="py-2 pr-3 font-medium">Mode</th>
              <th className="py-2 pr-3 font-medium">Skor</th>
              <th className="py-2 pr-3 font-medium">Lulus</th>
              <th className="py-2 font-medium">Selesai</th>
            </tr>
          </thead>
          <tbody>
            {recap.rows.map((row) => (
              <tr key={row.id} className="border-b border-border/70">
                <td className="py-2 pr-3">
                  <div className="font-medium">{row.userName}</div>
                  <div className="text-xs text-muted-foreground">{row.userEmail}</div>
                </td>
                <td className="py-2 pr-3">{row.packageTitle}</td>
                <td className="py-2 pr-3">{row.mode}</td>
                <td className="py-2 pr-3">{row.total ?? "—"}</td>
                <td className="py-2 pr-3">{row.passed == null ? "—" : row.passed ? "Ya" : "Tidak"}</td>
                <td className="py-2">
                  {row.submittedAt ? formatInTimeZone(row.submittedAt, range.timeZone) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
