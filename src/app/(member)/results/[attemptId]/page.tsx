import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, BookOpen, History } from "lucide-react";
import { ScaleBar } from "@/components/motion/bars";
import { ScoreReveal } from "@/components/results/score-reveal";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { pageMetadata } from "@/lib/seo";
import { requireUser } from "@/server/auth/session";
import { getAttemptForStudent } from "@/server/services/exam";

export const metadata = pageMetadata({
  title: "Hasil ujian",
  description: "Hasil skor simulasi dan latihan EPS-TOPIK.",
  path: "/results",
  index: false,
});

type PageProps = { params: Promise<{ attemptId: string }> };

function sectionName(section: string) {
  return section === "reading" ? "Membaca" : "Mendengar";
}

export default async function ResultsPage({ params }: PageProps) {
  const user = await requireUser();
  const { attemptId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) notFound();

  const result = await getAttemptForStudent(attemptId, user.id);
  if (!result.ok) {
    if (result.status === 404) notFound();
    if (result.status === 403) redirect("/dashboard");
    throw new Error(result.message);
  }

  const attempt = result.attempt;
  if (attempt.status === "in_progress") {
    redirect(`/exam/${attemptId}`);
  }

  const scores = attempt.scores;
  const categoryStats = attempt.categoryStats ?? [];
  const passed = Boolean(scores?.passed);

  return (
    <div className="bg-mesh min-h-full">
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10 sm:px-6">
        <section className="surface-card animate-fade-up space-y-8 p-6 sm:p-8">
          <div className="space-y-3 text-center sm:text-left">
            <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
              <Badge tone={attempt.status === "expired" ? "warning" : passed ? "success" : "warning"}>
                {attempt.status === "expired"
                  ? "Waktu habis"
                  : passed
                    ? "Lulus (latihan)"
                    : "Belum lulus (latihan)"}
              </Badge>
              <Badge>{attempt.mode === "practice" ? "Latihan" : "Simulasi"}</Badge>
            </div>
            <h1 className="text-3xl font-bold tracking-tight">
              {attempt.mode === "practice" ? "Hasil latihan" : "Hasil simulasi"}
            </h1>
            <p className="text-muted-foreground">{attempt.packageTitle}</p>
            <p className="text-sm text-muted-foreground">
              Nilai lulus di situs ini hanya untuk latihan. Seleksi EPS-TOPIK resmi juga bergantung pada ranking dan kuota.
            </p>
          </div>

          {scores ? (
            <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
              <ScoreReveal total={scores.total} maxTotal={scores.maxTotal} passed={passed} />
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border p-4">
                  <p className="text-sm text-muted-foreground">Skor total</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums">
                    {scores.total}
                    <span className="text-base font-medium text-muted-foreground"> / {scores.maxTotal}</span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">Ambang lulus: {scores.passingScore}</p>
                </div>
                <div className="rounded-xl border border-border p-4">
                  <p className="text-sm text-muted-foreground">Jawaban benar</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums">
                    {scores.correctCount}
                    <span className="text-base font-medium text-muted-foreground"> / {scores.totalQuestions}</span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Dijawab {scores.answeredCount} · {scores.pointsPerQuestion} poin/soal
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-muted-foreground">Skor belum tersedia.</p>
          )}

          {scores ? (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Per bagian</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {(["reading", "listening"] as const).map((section) => {
                  const max = scores.maxBySection[section];
                  if (max == null) return null;
                  const got = scores.bySection[section] ?? 0;
                  const pct = max > 0 ? Math.round((got / max) * 100) : 0;
                  return (
                    <div key={section} className="rounded-xl border border-border p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium">{sectionName(section)}</p>
                        <p className="text-sm font-semibold tabular-nums">
                          {got}/{max}
                        </p>
                      </div>
                      <div className="mt-3">
                        <ScaleBar percent={pct} />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{pct}%</p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {categoryStats.length ? (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Per kategori (sesi ini)</h2>
              <ul className="space-y-2">
                {categoryStats.map((row) => (
                  <li
                    key={row.categoryId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2.5 text-sm"
                  >
                    <span>
                      {row.categoryName}
                      <span className="text-muted-foreground"> · {sectionName(row.section)}</span>
                    </span>
                    <span className="font-medium tabular-nums">
                      {row.correct}/{row.total} ({Math.round(row.rate * 100)}%)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <Link href={`/results/${attemptId}/print`} className={buttonClassName({ variant: "outline" })}>
              Cetak laporan
            </Link>
            <Link href={`/results/${attemptId}/certificate`} className={buttonClassName({ variant: "outline" })}>
              Sertifikat latihan
            </Link>
            <Link href={`/results/${attemptId}/review`} className={buttonClassName({ size: "lg" })}>
              Tinjau jawaban
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link href="/dashboard" className={buttonClassName({ variant: "outline" })}>
              Dasbor
            </Link>
            <Link href="/history" className={buttonClassName({ variant: "ghost" })}>
              <History className="h-4 w-4" aria-hidden />
              Riwayat
            </Link>
            <Link href="/practice" className={buttonClassName({ variant: "ghost" })}>
              <BookOpen className="h-4 w-4" aria-hidden />
              Latihan lagi
            </Link>
          </div>
        </section>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Catatan</CardTitle>
            <CardDescription>
              Lulus di platform ini menandakan Anda mencapai ambang paket. Keputusan seleksi resmi HRD Korea terpisah.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Gunakan tinjauan jawaban untuk fokus pada kategori dengan persentase benar terendah.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
