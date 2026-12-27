import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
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

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <section className="surface-card animate-fade-up space-y-6 p-6 sm:p-8">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge tone={scores?.passed ? "success" : "warning"}>
              {attempt.status === "expired" ? "Waktu habis" : scores?.passed ? "Lulus (latihan)" : "Belum lulus (latihan)"}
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
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border p-4">
              <p className="text-sm text-muted-foreground">Skor total</p>
              <p className="mt-1 text-3xl font-bold tabular-nums">
                {scores.total}
                <span className="text-base font-medium text-muted-foreground"> / {scores.maxTotal}</span>
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                Ambang lulus latihan: {scores.passingScore}
              </p>
            </div>
            <div className="rounded-xl border border-border p-4">
              <p className="text-sm text-muted-foreground">Jawaban benar</p>
              <p className="mt-1 text-3xl font-bold tabular-nums">
                {scores.correctCount}
                <span className="text-base font-medium text-muted-foreground"> / {scores.totalQuestions}</span>
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                Dijawab {scores.answeredCount} soal · {scores.pointsPerQuestion} poin / soal
              </p>
            </div>
            {(["reading", "listening"] as const).map((section) => {
              const max = scores.maxBySection[section];
              if (max == null) return null;
              return (
                <div key={section} className="rounded-xl border border-border p-4">
                  <p className="text-sm text-muted-foreground">{sectionName(section)}</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums">
                    {scores.bySection[section] ?? 0}
                    <span className="text-base font-medium text-muted-foreground"> / {max}</span>
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-muted-foreground">Skor belum tersedia.</p>
        )}

        {categoryStats.length ? (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Per kategori (sesi ini)</h2>
            <ul className="space-y-2">
              {categoryStats.map((row) => (
                <li key={row.categoryId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                  <span>
                    {row.categoryName}
                    <span className="text-muted-foreground"> · {sectionName(row.section)}</span>
                  </span>
                  <span className="tabular-nums font-medium">
                    {row.correct}/{row.total} ({Math.round(row.rate * 100)}%)
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-3">
          <Link href="/dashboard" className={buttonClassName()}>
            Kembali ke dasbor
          </Link>
          <Link href={`/results/${attemptId}/review`} className={buttonClassName({ variant: "outline" })}>
            Tinjau jawaban
          </Link>
          <Link href="/history" className={buttonClassName({ variant: "ghost" })}>
            Riwayat
          </Link>
          <Link href="/practice" className={buttonClassName({ variant: "ghost" })}>
            Latihan lagi
          </Link>
        </div>
      </section>
    </div>
  );
}
