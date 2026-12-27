import Link from "next/link";
import { StartPackageAttemptForm } from "@/components/exam/start-attempt-form";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { requireUser } from "@/server/auth/session";
import { listPackages } from "@/server/services/content";
import { getWeakestCategoriesForUser, listActiveAttemptsForUser, listAttemptHistory } from "@/server/services/exam";

export const metadata = pageMetadata({
  title: "Dasbor",
  description: "Dasbor peserta latihan EPS-TOPIK.",
  path: "/dashboard",
  index: false,
});

export default async function DashboardPage() {
  const user = await requireUser();
  const [published, activeAttempts, history, weakest] = await Promise.all([
    listPackages({ status: "published" }),
    listActiveAttemptsForUser(user.id),
    listAttemptHistory(user.id, { pageSize: 5 }),
    getWeakestCategoriesForUser(user.id, 3),
  ]);
  const activeByPackage = new Map(
    activeAttempts.filter((row) => row.packageId && row.mode === "simulation").map((row) => [row.packageId!, row]),
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <section className="animate-fade-up space-y-8">
        <div className="space-y-3">
          <Badge tone="primary">Peserta</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Selamat datang, {user.name}</h1>
          <p className="text-muted-foreground">Anda masuk sebagai {user.email}.</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/practice" className={buttonClassName({ variant: "secondary", size: "sm" })}>
              Mode latihan
            </Link>
            <Link href="/history" className={buttonClassName({ variant: "outline", size: "sm" })}>
              Riwayat & kelemahan
            </Link>
          </div>
        </div>

        {activeAttempts.length ? (
          <div className="surface-card space-y-4 p-6">
            <h2 className="text-xl font-semibold">Lanjutkan sesi</h2>
            <ul className="space-y-3">
              {activeAttempts.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4">
                  <div>
                    <p className="font-semibold">{row.packageTitle}</p>
                    <p className="text-sm text-muted-foreground">
                      Mode {row.mode === "simulation" ? "simulasi" : "latihan"}
                      {row.currentSection ? ` · bagian ${row.currentSection}` : ""}
                    </p>
                  </div>
                  <Link href={`/exam/${row.id}`} className={buttonClassName({ variant: "secondary" })}>
                    Lanjutkan
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {weakest.length ? (
          <div className="surface-card space-y-3 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold">Fokus latihan</h2>
              <Link href="/history" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                Lihat semua
              </Link>
            </div>
            <ul className="grid gap-2 sm:grid-cols-3">
              {weakest.map((row) => (
                <li key={row.categoryId} className="rounded-xl border border-border p-3 text-sm">
                  <p className="font-semibold">{row.categoryName}</p>
                  <p className="mt-1 text-muted-foreground">
                    {row.correct}/{row.total} benar ({Math.round(row.rate * 100)}%)
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="surface-card p-6">
          <h2 className="text-xl font-semibold">Paket simulasi</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Mode simulasi memakai batas waktu server per bagian. Nilai lulus di sini hanya untuk latihan; seleksi resmi juga bergantung ranking dan kuota.
          </p>
          {published.length === 0 ? (
            <p className="mt-3 text-muted-foreground">
              Belum ada paket terbit. Minta administrator memublikasikan paket (soal listening butuh audio sebelum terbit).
            </p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {published.map((pack) => {
                const active = activeByPackage.get(pack.id);
                return (
                  <li key={pack.id} className="rounded-xl border border-border p-4">
                    <p className="font-semibold">{pack.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {Number(pack.questionCount)} soal · nilai lulus {pack.config.passingScore}
                      {" · "}
                      {pack.config.sectionOrder
                        .map((section) => `${section} ${pack.config.sectionDurationsMinutes[section]} mnt`)
                        .join(" · ")}
                    </p>
                    {pack.description ? (
                      <p className="mt-2 text-sm text-muted-foreground whitespace-pre-wrap">{pack.description}</p>
                    ) : null}
                    <div className="mt-4 flex flex-wrap gap-2">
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
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {history.rows.length ? (
          <div className="surface-card space-y-3 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold">Riwayat terbaru</h2>
              <Link href="/history" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                Semua riwayat
              </Link>
            </div>
            <ul className="space-y-2">
              {history.rows.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                  <span>
                    {row.packageTitle}
                    {row.scores ? ` · ${row.scores.total}/${row.scores.maxTotal}` : ""}
                  </span>
                  <Link href={`/results/${row.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                    Hasil
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {user.role === "admin" ? (
          <Link href="/admin" className={buttonClassName({ variant: "outline" })}>
            Buka area administrator
          </Link>
        ) : null}
      </section>
    </div>
  );
}
