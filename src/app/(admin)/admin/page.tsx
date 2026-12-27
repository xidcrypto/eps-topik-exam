import Link from "next/link";
import { BarChart3, ClipboardList, Settings, Shield, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DateRangeFilter } from "@/components/admin/date-range-filter";
import { StatCard } from "@/components/admin/stat-card";
import { pageMetadata } from "@/lib/seo";
import { formatInTimeZone } from "@/lib/datetime";
import { getOverviewStats, resolveDateRange } from "@/server/services/admin-reports";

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
  const sp = await searchParams;
  const range = await resolveDateRange({ from: first(sp.from), to: first(sp.to), days: 13 });
  const stats = await getOverviewStats(range);
  const maxAttempts = Math.max(1, ...stats.trend.map((t) => t.attempts));

  return (
    <section className="space-y-8">
      <div className="space-y-2">
        <Badge tone="primary">Ringkasan</Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Dasbor administrator</h1>
        <p className="max-w-2xl text-muted-foreground">
          Semua angka dari basis data (zona waktu {stats.range.timeZone}). Perubahan pengaturan ujian tidak mengubah
          percobaan yang sudah berjalan.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <DateRangeFilter action="/admin" from={stats.range.startKey} to={stats.range.endKey} />
        <p className="text-sm text-muted-foreground">
          Diperbarui {formatInTimeZone(new Date(), stats.range.timeZone)}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total anggota"
          value={stats.membersTotal}
          hint={`+${stats.membersNew} baru di rentang`}
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Aktif 7 hari"
          value={stats.activeMembers}
          hint="Sesi anggota belum kedaluwarsa"
          icon={<Shield className="h-4 w-4" />}
        />
        <StatCard
          label="Ujian hari ini"
          value={stats.examsToday}
          hint="Diserahkan / kedaluwarsa hari ini"
          icon={<ClipboardList className="h-4 w-4" />}
        />
        <StatCard
          label="Rata-rata skor"
          value={stats.averageScore ?? "—"}
          hint={
            stats.passRate != null
              ? `Lulus ${stats.passRate}% · ${stats.finishedAttempts} percobaan`
              : "Belum ada data"
          }
          icon={<BarChart3 className="h-4 w-4" />}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
          <div>
            <CardTitle>Tren percobaan selesai</CardTitle>
            <CardDescription>Jumlah percobaan yang berakhir per hari pada rentang terpilih.</CardDescription>
          </div>
          <Link href="/admin/recap" className={buttonClassName({ variant: "ghost", size: "sm" })}>
            Buka rekap
          </Link>
        </CardHeader>
        <CardContent>
          <div className="flex h-44 items-end gap-1.5 overflow-x-auto pb-8">
            {stats.trend.map((point) => (
              <div key={point.date} className="flex min-w-[1.85rem] flex-1 flex-col items-center gap-1">
                <span className="text-[10px] font-medium tabular-nums text-muted-foreground">{point.attempts}</span>
                <div
                  className="w-full rounded-t-md bg-gradient-to-t from-primary to-primary/70"
                  style={{ height: `${Math.max(6, (point.attempts / maxAttempts) * 100)}%` }}
                  title={`${point.date}: ${point.attempts} percobaan`}
                />
                <span className="origin-top-left rotate-[-50deg] text-[10px] text-muted-foreground whitespace-nowrap">
                  {point.date.slice(5)}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Konten: {stats.content.publishedQuestions}/{stats.content.questions} soal terbit ·{" "}
            {stats.content.publishedPackages}/{stats.content.packages} paket terbit
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Akses cepat</CardTitle>
            <CardDescription>Pintasan ke area yang sering digunakan.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Link href="/admin/results" className={buttonClassName()}>
              Hasil ujian
            </Link>
            <Link href="/admin/members" className={buttonClassName({ variant: "secondary" })}>
              Anggota
            </Link>
            <Link href="/admin/analysis" className={buttonClassName({ variant: "outline" })}>
              Analisis soal
            </Link>
            <Link href="/admin/settings" className={buttonClassName({ variant: "ghost" })}>
              <Settings className="h-4 w-4" aria-hidden />
              Pengaturan
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Integritas</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Kunci jawaban tidak dikirim ke peserta sebelum ujian selesai. Ekspor dilindungi dari formula injection.
              Media dilayani lewat API terautentikasi.
            </p>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
