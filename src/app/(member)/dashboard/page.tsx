import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  History,
  PlayCircle,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { ScoreTrend } from "@/components/member/score-trend";
import { ScaleBar } from "@/components/motion/bars";
import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
import { StartPackageAttemptForm } from "@/components/exam/start-attempt-form";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { pageMetadata } from "@/lib/seo";
import { enforceActiveAttemptRedirect } from "@/components/exam/active-attempt-redirect";
import { requireUser } from "@/server/auth/session";
import { listPackages } from "@/server/services/content";
import { getWeakestCategoriesForUser, listActiveAttemptsForUser, listAttemptHistory } from "@/server/services/exam";

export const metadata = pageMetadata({
  title: "Dasbor",
  description: "Dasbor peserta latihan EPS-TOPIK.",
  path: "/dashboard",
  index: false,
});

function scorePercent(scores: { total: number; maxTotal: number } | null | undefined) {
  if (!scores || !scores.maxTotal) return null;
  return (scores.total / scores.maxTotal) * 100;
}

export default async function DashboardPage() {
  const user = await requireUser();
  await enforceActiveAttemptRedirect(user.id, "/dashboard");
  const [published, activeAttempts, history, weakest] = await Promise.all([
    listPackages({ status: "published" }),
    listActiveAttemptsForUser(user.id),
    listAttemptHistory(user.id, { pageSize: 12 }),
    getWeakestCategoriesForUser(user.id, 4),
  ]);
  const activeByPackage = new Map(
    activeAttempts.filter((row) => row.packageId && row.mode === "simulation").map((row) => [row.packageId!, row]),
  );

  const finished = history.rows.filter((r) => r.scores);
  const trendPoints = [...finished]
    .reverse()
    .slice(-8)
    .map((row) => ({
      label: row.packageTitle,
      percent: scorePercent(row.scores) ?? 0,
    }));
  const avgPercent =
    trendPoints.length > 0
      ? trendPoints.reduce((sum, p) => sum + p.percent, 0) / trendPoints.length
      : null;
  const bestPercent =
    trendPoints.length > 0 ? Math.max(...trendPoints.map((p) => p.percent)) : null;
  const lastAttempt = activeAttempts[0] ?? null;

  // Recommend packages without an active sim, preferring ones never finished.
  const finishedPackageIds = new Set(finished.map((r) => r.packageId).filter(Boolean));
  const recommended = [...published].sort((a, b) => {
    const aDone = finishedPackageIds.has(a.id) ? 1 : 0;
    const bDone = finishedPackageIds.has(b.id) ? 1 : 0;
    return aDone - bDone;
  });

  return (
    <div className="bg-mesh min-h-full">
      <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        {/* Welcome */}
        <section className="animate-fade-up flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <Badge tone="primary">Peserta</Badge>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Halo, {user.name.split(" ")[0]}</h1>
            <p className="text-muted-foreground">
              Lanjutkan latihan atau mulai simulasi baru. Skor di sini hanya untuk latihan.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/practice" className={buttonClassName({ variant: "secondary" })}>
              <BookOpen className="h-4 w-4" aria-hidden />
              Mode latihan
            </Link>
            <Link href="/history" className={buttonClassName({ variant: "outline" })}>
              <History className="h-4 w-4" aria-hidden />
              Riwayat
            </Link>
          </div>
        </section>

        {/* Continue last attempt — prominent */}
        {lastAttempt ? (
          <Card className="animate-fade-up border-primary/25 bg-primary-soft/40 shadow-[var(--shadow-lift)]">
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="space-y-1">
                <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
                  <PlayCircle className="h-4 w-4" aria-hidden />
                  Lanjutkan sesi aktif
                </p>
                <p className="text-xl font-bold tracking-tight">{lastAttempt.packageTitle}</p>
                <p className="text-sm text-muted-foreground">
                  Mode {lastAttempt.mode === "simulation" ? "simulasi" : "latihan"}
                  {lastAttempt.currentSection
                    ? ` · bagian ${lastAttempt.currentSection === "reading" ? "membaca" : "mendengar"}`
                    : ""}
                </p>
              </div>
              <Link href={`/exam/${lastAttempt.id}`} className={buttonClassName({ size: "lg" })}>
                Lanjutkan ujian
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </CardContent>
          </Card>
        ) : null}

        {/* Stats row */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Reveal>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total selesai</CardDescription>
              <CardTitle className="text-3xl tabular-nums">
                <CountUp value={history.total} />
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">Simulasi & latihan</CardContent>
          </Card>
          </Reveal>
          <Reveal delay={0.04}>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Rata-rata skor</CardDescription>
              <CardTitle className="text-3xl tabular-nums">
                {avgPercent != null ? (
                  <>
                    <CountUp value={Math.round(avgPercent)} />%
                  </>
                ) : (
                  "—"
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">Dari sesi dengan nilai</CardContent>
          </Card>
          </Reveal>
          <Reveal delay={0.08}>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Skor terbaik</CardDescription>
              <CardTitle className="text-3xl tabular-nums text-success">
                {bestPercent != null ? (
                  <>
                    <CountUp value={Math.round(bestPercent)} />%
                  </>
                ) : (
                  "—"
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">Persentase dari nilai maks</CardContent>
          </Card>
          </Reveal>
          <Reveal delay={0.12}>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Sesi aktif</CardDescription>
              <CardTitle className="text-3xl tabular-nums">
                <CountUp value={activeAttempts.length} />
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">Dapat dilanjutkan kapan saja</CardContent>
          </Card>
          </Reveal>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          {/* Score trend */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 text-primary">
                <TrendingUp className="h-5 w-5" aria-hidden />
                <CardTitle>Tren skor</CardTitle>
              </div>
              <CardDescription>Persentase skor total pada percobaan terakhir Anda.</CardDescription>
            </CardHeader>
            <CardContent>
              <ScoreTrend points={trendPoints} />
            </CardContent>
          </Card>

          {/* Weak categories */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-primary">
                  <Target className="h-5 w-5" aria-hidden />
                  <CardTitle>Kategori lemah</CardTitle>
                </div>
                <Link href="/history" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                  Detail
                </Link>
              </div>
              <CardDescription>Fokus latihan berdasarkan jawaban yang salah.</CardDescription>
            </CardHeader>
            <CardContent>
              {weakest.length === 0 ? (
                <EmptyState
                  title="Belum ada data"
                  description="Selesaikan setidaknya satu ujian untuk melihat kategori terlemah."
                  className="border-0 bg-transparent py-6"
                />
              ) : (
                <ul className="space-y-3">
                  {weakest.map((row) => (
                    <li key={row.categoryId} className="rounded-xl border border-border p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold">{row.categoryName}</p>
                        <span className="text-sm font-semibold tabular-nums text-muted-foreground">
                          {Math.round(row.rate * 100)}%
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {row.section === "reading" ? "Membaca" : "Mendengar"} · {row.correct}/{row.total} benar
                      </p>
                      <div className="mt-2">
                        <ScaleBar percent={Math.round(row.rate * 100)} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Other active attempts */}
        {activeAttempts.length > 1 ? (
          <Card>
            <CardHeader>
              <CardTitle>Sesi aktif lainnya</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {activeAttempts.slice(1).map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4"
                  >
                    <div>
                      <p className="font-semibold">{row.packageTitle}</p>
                      <p className="text-sm text-muted-foreground">
                        Mode {row.mode === "simulation" ? "simulasi" : "latihan"}
                      </p>
                    </div>
                    <Link href={`/exam/${row.id}`} className={buttonClassName({ variant: "secondary" })}>
                      Lanjutkan
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}

        {/* Recommended / packages */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
                <Sparkles className="h-4 w-4" aria-hidden />
                Paket direkomendasikan
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight">Simulasi & latihan paket</h2>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                Mode simulasi memakai batas waktu server. Nilai lulus hanya untuk latihan; seleksi resmi juga bergantung ranking dan kuota.
              </p>
            </div>
          </div>

          {recommended.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-6 w-6" />}
              title="Belum ada paket terbit"
              description="Minta administrator memublikasikan paket. Soal listening butuh audio sebelum terbit."
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {recommended.map((pack) => {
                const active = activeByPackage.get(pack.id);
                const tried = finishedPackageIds.has(pack.id);
                return (
                  <li key={pack.id}>
                    <Card className="h-full transition hover:shadow-[var(--shadow-lift)]">
                      <CardHeader>
                        <div className="flex flex-wrap items-center gap-2">
                          {!tried ? <Badge tone="primary">Baru untuk Anda</Badge> : <Badge>Sudah pernah</Badge>}
                          {active ? <Badge tone="warning">Sesi aktif</Badge> : null}
                        </div>
                        <CardTitle className="text-xl">{pack.title}</CardTitle>
                        {pack.description ? (
                          <CardDescription className="line-clamp-2 whitespace-pre-wrap">{pack.description}</CardDescription>
                        ) : null}
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                          {Number(pack.questionCount)} soal · lulus {pack.config.passingScore}
                          {" · "}
                          {pack.config.sectionOrder
                            .map(
                              (section) =>
                                `${section === "reading" ? "baca" : "dengar"} ${pack.config.sectionDurationsMinutes[section]} mnt`,
                            )
                            .join(" · ")}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {active ? (
                            <Link href={`/exam/${active.id}`} className={buttonClassName({ variant: "secondary" })}>
                              Lanjutkan simulasi
                            </Link>
                          ) : (
                            <StartPackageAttemptForm packageId={pack.id} mode="simulation" label="Mulai simulasi" />
                          )}
                          <StartPackageAttemptForm
                            packageId={pack.id}
                            mode="practice"
                            label="Latihan paket"
                            variant="outline"
                          />
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Recent history */}
        {history.rows.length ? (
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
              <CardTitle>Riwayat terbaru</CardTitle>
              <Link href="/history" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                Semua riwayat
              </Link>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-border">
                {history.rows.slice(0, 5).map((row) => {
                  const pct = scorePercent(row.scores);
                  return (
                    <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm first:pt-0 last:pb-0">
                      <div>
                        <p className="font-medium">{row.packageTitle}</p>
                        <p className="text-muted-foreground">
                          {row.mode === "simulation" ? "Simulasi" : "Latihan"}
                          {pct != null ? ` · ${Math.round(pct)}%` : ""}
                          {row.scores ? ` (${row.scores.total}/${row.scores.maxTotal})` : ""}
                        </p>
                      </div>
                      <Link
                        href={`/results/${row.id}`}
                        className={buttonClassName({ variant: "ghost", size: "sm" })}
                      >
                        Hasil
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        ) : null}

        {user.role === "admin" ? (
          <Link href="/admin" className={buttonClassName({ variant: "outline" })}>
            Buka area administrator
          </Link>
        ) : null}
      </div>
    </div>
  );
}
