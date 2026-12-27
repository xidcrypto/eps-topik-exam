import Link from "next/link";
import { ExportLinks } from "@/components/admin/export-links";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { getQuestionAnalysis } from "@/server/services/admin-reports";

export const metadata = pageMetadata({
  title: "Analisis soal",
  path: "/admin/analysis",
  index: false,
});

export default async function AdminAnalysisPage() {
  const analysis = await getQuestionAnalysis({ limit: 100 });

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <Badge tone="primary">Analisis</Badge>
          <h1 className="text-3xl font-bold tracking-tight">Analisis soal</h1>
          <p className="text-muted-foreground">
            Berdasarkan {analysis.sampleSize} percobaan selesai terbaru. Ambang: terlalu mudah ≥90%, terlalu sulit
            ≤25% (min. 5 jawaban).
          </p>
        </div>
        <ExportLinks kind="analysis" />
      </div>

      <div className="surface-card p-5">
        <h2 className="text-lg font-semibold">Kategori terlemah</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {analysis.weakestCategories.length === 0 ? (
            <li className="text-sm text-muted-foreground">Belum ada data.</li>
          ) : (
            analysis.weakestCategories.map((c) => (
              <li key={`${c.section}-${c.name}`} className="rounded-lg border border-border px-3 py-2 text-sm">
                <div className="font-medium">
                  {c.name}{" "}
                  <span className="text-muted-foreground">({c.section})</span>
                </div>
                <div className="text-muted-foreground">
                  Benar {c.correctRate ?? "—"}% · n={c.appearances}
                </div>
              </li>
            ))
          )}
        </ul>
      </div>

      <div className="surface-card overflow-x-auto p-5">
        <h2 className="text-lg font-semibold">Soal (diurutkan dari tersulit)</h2>
        <table className="mt-4 w-full min-w-[52rem] text-left text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th className="py-2 pr-2 font-medium">Soal</th>
              <th className="py-2 pr-2 font-medium">Benar %</th>
              <th className="py-2 pr-2 font-medium">n</th>
              <th className="py-2 pr-2 font-medium">Tersering</th>
              <th className="py-2 font-medium">Kesulitan</th>
            </tr>
          </thead>
          <tbody>
            {analysis.questions.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-muted-foreground">
                  Belum ada percobaan selesai untuk dianalisis.
                </td>
              </tr>
            ) : (
              analysis.questions.map((q) => (
                <tr key={q.questionId} className="border-b border-border/70 align-top">
                  <td className="py-3 pr-2">
                    <div className="line-clamp-2 font-medium">{q.prompt}</div>
                    <div className="text-xs text-muted-foreground">
                      {q.section} · {q.categoryName}
                    </div>
                    <Link
                      href={`/admin/questions/${q.questionId}`}
                      className={buttonClassName({ variant: "ghost", size: "sm" }) + " mt-1"}
                    >
                      Buka soal
                    </Link>
                  </td>
                  <td className="py-3 pr-2 font-semibold">
                    {q.correctRate != null ? `${q.correctRate}%` : "—"}
                  </td>
                  <td className="py-3 pr-2">
                    {q.answered}/{q.appearances}
                  </td>
                  <td className="py-3 pr-2">
                    {q.mostChosenOption ? (
                      <>
                        <div className="line-clamp-2">{q.mostChosenOption.label}</div>
                        <div className="text-xs text-muted-foreground">{q.mostChosenOption.count}x</div>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="py-3">
                    {q.difficulty === "too_easy"
                      ? "Terlalu mudah"
                      : q.difficulty === "too_hard"
                        ? "Terlalu sulit"
                        : q.difficulty === "balanced"
                          ? "Seimbang"
                          : "Data kurang"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
