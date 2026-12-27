import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { StartCategoryPracticeForm, StartPackageAttemptForm } from "@/components/exam/start-attempt-form";
import { ScaleBar } from "@/components/motion/bars";
import { ReviewFilters } from "@/components/results/review-filters";
import { ScoreReveal } from "@/components/results/score-reveal";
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

function formatUsed(start: string, end: string | null) {
  if (!end) return "—";
  const minutes = Math.max(0, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60_000));
  if (minutes < 60) return `${minutes} mnt`;
  return `${Math.floor(minutes / 60)} jam ${minutes % 60} mnt`;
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
  if (attempt.status === "in_progress") redirect(`/exam/${attemptId}`);

  const scores = attempt.scores;
  const passed = Boolean(scores?.passed);
  const correct = scores?.correctCount ?? 0;
  const answered = scores?.answeredCount ?? 0;
  const total = scores?.totalQuestions ?? attempt.questions.length;
  const wrong = Math.max(0, answered - correct);
  const empty = Math.max(0, total - answered);
  const percent = scores && scores.maxTotal > 0 ? Math.round((scores.total / scores.maxTotal) * 100) : 0;
  const statusLabel =
    attempt.status === "expired" ? "Waktu habis" : passed ? "Lulus (latihan)" : "Belum lulus (latihan)";
  const weakest = [...(attempt.categoryStats ?? [])].sort((a, b) => a.rate - b.rate).slice(0, 3);

  const reviewItems = attempt.questions.map((question, index) => {
    const answer = attempt.answers[question.id];
    const chosen = answer?.optionId ?? null;
    const key = question.options.find((option) => "isCorrect" in option && option.isCorrect);
    return {
      id: question.id,
      index: index + 1,
      section: question.section,
      categoryName: question.categoryName,
      prompt: question.prompt,
      passage: question.passage ?? null,
      explanation: "explanation" in question && question.explanation ? question.explanation : null,
      isCorrect: Boolean(chosen && key && chosen === key.id),
      unanswered: !chosen,
      flagged: Boolean(answer?.flagged),
      options: question.options.map((option) => ({
        id: option.id,
        text: option.text,
        isKey: Boolean("isCorrect" in option && option.isCorrect),
        isChosen: chosen === option.id,
        imageId: option.imageId ?? null,
      })),
    };
  });

  return (
    <div className="bg-background">
      <div className="mx-auto w-full max-w-lg px-4 pb-6 pt-4">
        <section className="space-y-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              {attempt.mode === "practice" ? "Hasil latihan" : "Hasil simulasi"}
            </h1>
            <p className="truncate text-sm text-muted-foreground">{attempt.packageTitle}</p>
          </div>

          <div className="flex items-center gap-3">
            {scores ? (
              <ScoreReveal
                compact
                total={scores.total}
                maxTotal={scores.maxTotal}
                passed={passed}
                label={statusLabel}
                className="shrink-0"
              />
            ) : (
              <p className="text-sm text-muted-foreground">Skor belum tersedia.</p>
            )}
            <ul className="grid min-w-0 flex-1 grid-cols-3 gap-1 text-center">
              {[
                { label: "Benar", value: correct, tone: "text-success" },
                { label: "Salah", value: wrong, tone: "text-destructive" },
                { label: "Kosong", value: empty, tone: "text-muted-foreground" },
              ].map((item) => (
                <li key={item.label} className="rounded-xl border border-border bg-card px-1 py-2">
                  <p className={`text-lg font-bold tabular-nums ${item.tone}`}>{item.value}</p>
                  <p className="text-[11px] font-medium text-muted-foreground">{item.label}</p>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-sm font-medium">Waktu {formatUsed(attempt.startedAt, attempt.submittedAt)}</p>
          {scores ? (
            <p className="text-xs leading-5 text-muted-foreground">
              Nilai lulus latihan {scores.passingScore}. Seleksi resmi juga bergantung pada ranking dan kuota.
            </p>
          ) : null}
          {!passed ? (
            <p className="text-sm leading-6 text-foreground">
              {percent < 40
                ? "Awal yang baik. Ulangi soal yang salah — skor naik dari latihan yang terarah."
                : "Hampir. Fokus pada kategori terlemah, lalu ulangi."}
            </p>
          ) : null}

          <div className="flex flex-col gap-2">
            <a href="#pembahasan" className={buttonClassName({ size: "lg", className: "w-full" })}>
              Lihat pembahasan
            </a>
            {attempt.packageId ? (
              <StartPackageAttemptForm
                packageId={attempt.packageId}
                mode={attempt.mode}
                label="Ulangi"
                variant="outline"
                block
              />
            ) : attempt.sourceCategoryId ? (
              <StartCategoryPracticeForm categoryId={attempt.sourceCategoryId} label="Ulangi" block />
            ) : (
              <Link href="/practice" className={buttonClassName({ variant: "outline", size: "lg", className: "w-full" })}>
                Ulangi
              </Link>
            )}
            <Link href="/dashboard" className={buttonClassName({ variant: "ghost", size: "lg", className: "w-full" })}>
              Ke dasbor
            </Link>
          </div>
        </section>

        {scores ? (
          <section className="mt-6 grid gap-2 sm:grid-cols-2" aria-label="Skor per bagian">
            {(["reading", "listening"] as const).map((section) => {
              const max = scores.maxBySection[section];
              if (max == null) return null;
              const got = scores.bySection[section] ?? 0;
              const pct = max > 0 ? Math.round((got / max) * 100) : 0;
              return (
                <div key={section} className="rounded-xl border border-border bg-card p-3">
                  <div className="flex items-center justify-between text-sm">
                    <p className="font-medium">{sectionName(section)}</p>
                    <p className="font-semibold tabular-nums">
                      {got}/{max}
                    </p>
                  </div>
                  <div className="mt-2">
                    <ScaleBar percent={pct} />
                  </div>
                </div>
              );
            })}
          </section>
        ) : null}

        <section id="pembahasan" className="mt-6 scroll-mt-20 space-y-4">
          <h2 className="text-lg font-bold tracking-tight">Pembahasan</h2>
          {weakest.length ? (
            <div>
              <h3 className="text-sm font-semibold">Kategori terlemah</h3>
              <ul className="mt-2 space-y-1">
                {weakest.map((row) => (
                  <li key={row.categoryId} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm">
                    <span className="min-w-0 truncate">
                      {row.categoryName}
                      <span className="text-muted-foreground"> · {sectionName(row.section)}</span>
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">{Math.round(row.rate * 100)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <ReviewFilters questions={reviewItems} />
          <div className="flex flex-wrap gap-3 text-sm">
            <Link href={`/results/${attemptId}/print`} className="font-semibold text-primary underline-offset-4 hover:underline">
              Cetak laporan
            </Link>
            <Link href={`/results/${attemptId}/certificate`} className="font-semibold text-primary underline-offset-4 hover:underline">
              Sertifikat latihan
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
