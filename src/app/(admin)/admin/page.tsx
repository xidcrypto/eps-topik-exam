import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { DateRangeFilter } from "@/components/admin/date-range-filter";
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

  const cards = [
    { label: "Total anggota", value: stats.membersTotal, hint: `+${stats.membersNew} baru di rentang` },
    { label: "Aktif 7 hari", value: stats.activeMembers, hint: "Sesi anggota belum kedaluwarsa" },
    { label: "Ujian hari ini", value: stats.examsToday, hint: "Diserahkan / kedaluwarsa hari ini" },
    {
      label: "Rata-rata skor",
      value: stats.averageScore ?? "—",
      hint: stats.passRate != null ? `Lulus ${stats.passRate}% · ${stats.finishedAttempts} percobaan` : "Belum ada data",
    },
  ];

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
        {cards.map((card) => (
          <div key={card.label} className="surface-card p-5">
            <p className="text-sm text-muted-foreground">{card.label}</p>
            <p className="mt-2 text-3xl font-bold">{card.value}</p>
            <p className="mt-1 text-sm text-muted-foreground">{card.hint}</p>
          </div>
        ))}
      </div>

      <div className="surface-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">Tren percobaan selesai</h2>
          <Link href="/admin/recap" className={buttonClassName({ variant: "ghost", size: "sm" })}>
            Buka rekap
          </Link>
        </div>
        <div className="flex h-40 items-end gap-1 overflow-x-auto pb-6">
          {stats.trend.map((point) => (
            <div key={point.date} className="flex min-w-[1.75rem] flex-1 flex-col items-center gap-1">
              <div
                className="w-full rounded-t bg-primary/80"
                style={{ height: `${Math.max(4, (point.attempts / maxAttempts) * 100)}%` }}
                title={`${point.date}: ${point.attempts} percobaan`}
              />
              <span className="rotate-[-55deg] text-[10px] text-muted-foreground whitespace-nowrap origin-top-left">
                {point.date.slice(5)}
              </span>
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Konten: {stats.content.publishedQuestions}/{stats.content.questions} soal terbit ·{" "}
          {stats.content.publishedPackages}/{stats.content.packages} paket terbit
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="surface-card p-6">
          <h2 className="text-xl font-semibold">Akses cepat</h2>
          <div className="mt-4 flex flex-wrap gap-3">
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
              Pengaturan
            </Link>
          </div>
        </div>
        <div className="surface-card p-6">
          <h2 className="text-xl font-semibold">Integritas</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Kunci jawaban tidak dikirim ke peserta sebelum ujian selesai. Ekspor dilindungi dari formula injection.
            Media dilayani lewat API terautentikasi.
          </p>
        </div>
      </div>
    </section>
  );
}
