import Link from "next/link";
import { History, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { pageMetadata } from "@/lib/seo";
import { enforceActiveAttemptRedirect } from "@/components/exam/active-attempt-redirect";
import { requireUser } from "@/server/auth/session";
import { getWeakestCategoriesForUser, listAttemptHistory } from "@/server/services/exam";

export const metadata = pageMetadata({
  title: "Riwayat ujian",
  description: "Riwayat simulasi dan latihan EPS-TOPIK.",
  path: "/history",
  index: false,
});

type PageProps = { searchParams: Promise<{ page?: string; mode?: string }> };

function formatWhen(iso: string | null) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

function percent(rate: number) {
  return `${Math.round(rate * 100)}%`;
}

export default async function HistoryPage({ searchParams }: PageProps) {
  const user = await requireUser();
  await enforceActiveAttemptRedirect(user.id, "/history");
  const params = await searchParams;
  const mode = params.mode === "practice" || params.mode === "simulation" ? params.mode : undefined;
  const page = Number(params.page ?? "1") || 1;

  const [history, weakest] = await Promise.all([
    listAttemptHistory(user.id, { mode, page, pageSize: 15 }),
    getWeakestCategoriesForUser(user.id, 6),
  ]);

  const totalPages = Math.max(1, Math.ceil(history.total / history.pageSize));

  return (
    <div className="bg-mesh min-h-full">
      <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        <section className="animate-fade-up space-y-3">
          <Badge tone="primary">Riwayat</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Riwayat & kelemahan</h1>
          <p className="max-w-2xl text-muted-foreground">
            Hanya menampilkan percobaan Anda. Waktu ditampilkan dalam zona Asia/Jakarta.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard" className={buttonClassName({ variant: "outline", size: "sm" })}>
              Dasbor
            </Link>
            <Link href="/practice" className={buttonClassName({ variant: "outline", size: "sm" })}>
              Latihan
            </Link>
          </div>
        </section>

        <section className="surface-card space-y-4 p-6">
          <div className="flex items-center gap-2 text-primary">
            <Target className="h-5 w-5" aria-hidden />
            <h2 className="text-xl font-semibold text-foreground">Kategori terlemah</h2>
          </div>
          {weakest.length === 0 ? (
            <EmptyState
              title="Belum ada data"
              description="Selesaikan setidaknya satu ujian untuk melihat analisis kategori."
              className="border-0 bg-transparent py-8"
            />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {weakest.map((row) => (
                <li key={row.categoryId} className="rounded-xl border border-border p-4 transition hover:shadow-[var(--shadow-xs)]">
                  <p className="font-semibold">{row.categoryName}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {row.section === "reading" ? "Membaca" : "Mendengar"} · benar {row.correct}/{row.total} (
                    {percent(row.rate)})
                  </p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.max(4, Math.round(row.rate * 100))}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="surface-card space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-primary">
              <History className="h-5 w-5" aria-hidden />
              <h2 className="text-xl font-semibold text-foreground">Percobaan selesai</h2>
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              <Link href="/history" className={buttonClassName({ variant: !mode ? "secondary" : "ghost", size: "sm" })}>
                Semua
              </Link>
              <Link
                href="/history?mode=simulation"
                className={buttonClassName({ variant: mode === "simulation" ? "secondary" : "ghost", size: "sm" })}
              >
                Simulasi
              </Link>
              <Link
                href="/history?mode=practice"
                className={buttonClassName({ variant: mode === "practice" ? "secondary" : "ghost", size: "sm" })}
              >
                Latihan
              </Link>
            </div>
          </div>

          {history.rows.length === 0 ? (
            <EmptyState
              icon={<History className="h-6 w-6" />}
              title="Belum ada riwayat"
              description="Mulai simulasi atau latihan dari dasbor untuk melihat hasil di sini."
              action={
                <Link href="/dashboard" className={buttonClassName({ size: "sm" })}>
                  Buka dasbor
                </Link>
              }
            />
          ) : (
            <ul className="space-y-3">
              {history.rows.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4 transition hover:shadow-[var(--shadow-xs)]"
                >
                  <div>
                    <p className="font-semibold">{row.packageTitle}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {row.mode === "simulation" ? "Simulasi" : "Latihan"}
                      {" · "}
                      {row.status === "expired" ? "Waktu habis" : "Selesai"}
                      {" · "}
                      {formatWhen(row.submittedAt ?? row.startedAt)}
                      {row.scores
                        ? ` · skor ${row.scores.total}/${row.scores.maxTotal}${row.scores.passed ? " · lulus latihan" : ""}`
                        : ""}
                    </p>
                  </div>
                  <Link href={`/results/${row.id}`} className={buttonClassName({ variant: "outline", size: "sm" })}>
                    Lihat hasil
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {totalPages > 1 ? (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {page > 1 ? (
                <Link
                  href={`/history?page=${page - 1}${mode ? `&mode=${mode}` : ""}`}
                  className={buttonClassName({ variant: "outline", size: "sm" })}
                >
                  Sebelumnya
                </Link>
              ) : null}
              <span className="text-sm text-muted-foreground">
                Halaman {page} / {totalPages}
              </span>
              {page < totalPages ? (
                <Link
                  href={`/history?page=${page + 1}${mode ? `&mode=${mode}` : ""}`}
                  className={buttonClassName({ variant: "outline", size: "sm" })}
                >
                  Berikutnya
                </Link>
              ) : null}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
