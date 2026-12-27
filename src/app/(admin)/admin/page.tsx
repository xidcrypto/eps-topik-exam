import Link from "next/link";
import { DateRangeControls } from "@/components/admin/date-range-controls";
import { KpiCard } from "@/components/admin/kpi-card";
import { ColumnBars } from "@/components/motion/bars";
import { ScaleBar } from "@/components/motion/bars";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { pageMetadata } from "@/lib/seo";
import { formatIdNumber } from "@/lib/format-id";
import { formatInTimeZone } from "@/lib/datetime";
import { requireAdmin } from "@/server/auth/session";
import { getAdminOverview } from "@/server/services/admin-overview";

export const metadata = pageMetadata({
  title: "Ringkasan admin",
  path: "/admin",
  index: false,
});

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminHomePage({ searchParams }: PageProps) {
  await requireAdmin();
  const sp = await searchParams;
  const overview = await getAdminOverview({
    from: first(sp.from),
    to: first(sp.to),
    preset: first(sp.preset),
  });
  const maxSection = Math.max(overview.sections.reading ?? 0, overview.sections.listening ?? 0, 1);

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Ringkasan</h1>
          <p className="max-w-2xl text-muted-foreground">
            Angka dari basis data, zona waktu {overview.timeZone}. Diperbarui{" "}
            {formatInTimeZone(new Date(), overview.timeZone)}.
          </p>
        </div>
        <DateRangeControls
          action="/admin"
          from={overview.range.startKey}
          to={overview.range.endKey}
          preset={overview.preset}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Pendaftaran" value={overview.kpis.newMembers.value} delta={overview.kpis.newMembers.delta} spark={overview.kpis.newMembers.spark} />
        <KpiCard label="Percobaan selesai" value={overview.kpis.attempts.value} delta={overview.kpis.attempts.delta} spark={overview.kpis.attempts.spark} />
        <KpiCard label="Tingkat lulus" value={overview.kpis.passRate.value} digits={1} suffix="%" delta={overview.kpis.passRate.delta} spark={overview.kpis.passRate.spark} />
        <KpiCard label="Rata-rata skor" value={overview.kpis.averageScore.value} digits={1} delta={overview.kpis.averageScore.delta} spark={overview.kpis.averageScore.spark} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Pendaftaran</CardTitle>
            <CardDescription>Anggota baru per hari pada rentang terpilih.</CardDescription>
          </CardHeader>
          <CardContent>
            {overview.series.every((point) => point.registrations === 0) ? (
              <p className="text-sm text-muted-foreground">Belum ada pendaftaran pada rentang ini.</p>
            ) : (
              <ColumnBars
                items={overview.series.map((point) => ({
                  key: point.date,
                  label: point.date.slice(8),
                  value: point.registrations,
                  title: `${point.date}: ${formatIdNumber(point.registrations)} pendaftar`,
                }))}
              />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Percobaan</CardTitle>
            <CardDescription>Ujian yang diserahkan atau kedaluwarsa per hari.</CardDescription>
          </CardHeader>
          <CardContent>
            {overview.series.every((point) => point.attempts === 0) ? (
              <p className="text-sm text-muted-foreground">Belum ada percobaan selesai pada rentang ini.</p>
            ) : (
              <ColumnBars
                items={overview.series.map((point) => ({
                  key: point.date,
                  label: point.date.slice(8),
                  value: point.attempts,
                  title: `${point.date}: ${formatIdNumber(point.attempts)} percobaan`,
                }))}
              />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Tingkat lulus</CardTitle>
            <CardDescription>Persen lulus dari percobaan yang punya skor.</CardDescription>
          </CardHeader>
          <CardContent>
            {overview.kpis.passRate.value == null ? (
              <p className="text-sm text-muted-foreground">Belum ada skor pada rentang ini.</p>
            ) : (
              <ColumnBars
                items={overview.series.map((point) => ({
                  key: point.date,
                  label: point.date.slice(8),
                  value: point.passRate,
                  title: `${point.date}: ${formatIdNumber(point.passRate, 1)}%`,
                }))}
              />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Distribusi skor</CardTitle>
            <CardDescription>Kelompok skor percobaan selesai.</CardDescription>
          </CardHeader>
          <CardContent>
            {overview.buckets.every((bucket) => bucket.total === 0) ? (
              <p className="text-sm text-muted-foreground">Belum ada distribusi skor.</p>
            ) : (
              <ColumnBars
                items={overview.buckets.map((bucket) => ({
                  key: String(bucket.bucket),
                  label: bucket.label,
                  value: bucket.total,
                  title: `${bucket.label}: ${formatIdNumber(bucket.total)}`,
                }))}
              />
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Kinerja bagian</CardTitle>
          <CardDescription>Rata-rata skor membaca dan mendengar.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Membaca</span>
              <span className="tabular-nums">{overview.sections.reading == null ? "—" : formatIdNumber(overview.sections.reading, 1)}</span>
            </div>
            <ScaleBar percent={((overview.sections.reading ?? 0) / maxSection) * 100} />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Mendengar</span>
              <span className="tabular-nums">{overview.sections.listening == null ? "—" : formatIdNumber(overview.sections.listening, 1)}</span>
            </div>
            <ScaleBar percent={((overview.sections.listening ?? 0) / maxSection) * 100} />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
            <div>
              <CardTitle>Sedang berjalan</CardTitle>
              <CardDescription>Sisa waktu dihitung dari batas waktu server.</CardDescription>
            </div>
            <Link href="/admin/results?status=in_progress" className="text-sm font-semibold text-primary hover:underline">
              Lihat semua
            </Link>
          </CardHeader>
          <CardContent>
            {overview.live.length === 0 ? (
              <p className="text-sm text-muted-foreground">Tidak ada ujian yang sedang berjalan.</p>
            ) : (
              <ul className="divide-y divide-border">
                {overview.live.map((row) => (
                  <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div className="min-w-0">
                      <p className="font-medium">{row.userName}</p>
                      <p className="truncate text-sm text-muted-foreground">
                        {row.packageTitle} · {row.mode === "simulation" ? "Simulasi" : "Latihan"}
                        {row.section ? ` · ${row.section === "reading" ? "Membaca" : "Mendengar"}` : ""}
                      </p>
                    </div>
                    <div className="text-right text-sm">
                      <p className="font-semibold tabular-nums">{row.remainingLabel}</p>
                      <p className="text-muted-foreground">{formatIdNumber(row.violations)} pelanggaran</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Aktivitas terbaru</CardTitle>
          </CardHeader>
          <CardContent>
            {overview.recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada aktivitas.</p>
            ) : (
              <ul className="space-y-3">
                {overview.recent.map((row) => (
                  <li key={row.id}>
                    <p className="text-sm font-medium">{row.action}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {row.actorName} · {formatInTimeZone(row.createdAt, overview.timeZone)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Perlu perhatian</CardTitle>
          <CardDescription>Akun tertunda, audio rusak, dan soal tersulit dari sampel terbaru.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-3">
          <div>
            <h2 className="text-sm font-semibold">Akun menunggu</h2>
            {overview.attention.pending.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">Tidak ada akun nonaktif.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {overview.attention.pending.map((row) => (
                  <li key={row.id}>
                    <Link href={`/admin/members/${row.id}`} className="text-sm font-medium hover:underline">{row.name}</Link>
                    <p className="truncate text-xs text-muted-foreground">{row.email}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h2 className="text-sm font-semibold">Audio rusak</h2>
            {overview.attention.brokenAudio.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">Tidak ada soal mendengar terbit tanpa audio.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {overview.attention.brokenAudio.map((row) => (
                  <li key={row.id}>
                    <Link href={`/admin/questions/${row.id}`} className="text-sm hover:underline">{row.prompt}</Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h2 className="text-sm font-semibold">Soal tersulit</h2>
            {overview.attention.hardest.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">Belum cukup jawaban untuk menilai kesulitan.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {overview.attention.hardest.map((row) => (
                  <li key={row.id} className="flex items-start justify-between gap-3">
                    <Link href={`/admin/questions/${row.id}`} className="text-sm hover:underline">{row.prompt}</Link>
                    <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{formatIdNumber(row.correctRate ?? 0, 1)}%</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
