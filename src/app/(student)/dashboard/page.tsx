import Link from "next/link";
import { StartSimulationForm } from "@/components/exam/start-simulation-form";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { requireUser } from "@/server/auth/session";
import { listPackages } from "@/server/services/content";
import { listActiveAttemptsForUser } from "@/server/services/exam";

export const metadata = pageMetadata({
  title: "Dasbor",
  description: "Dasbor peserta latihan EPS-TOPIK.",
  path: "/dashboard",
  index: false,
});

export default async function DashboardPage() {
  const user = await requireUser();
  const [published, activeAttempts] = await Promise.all([
    listPackages({ status: "published" }),
    listActiveAttemptsForUser(user.id),
  ]);
  const activeByPackage = new Map(activeAttempts.map((row) => [row.packageId, row]));

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <section className="animate-fade-up space-y-8">
        <div className="space-y-3">
          <Badge tone="primary">Peserta</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Selamat datang, {user.name}</h1>
          <p className="text-muted-foreground">Anda masuk sebagai {user.email}.</p>
        </div>

        {activeAttempts.length ? (
          <div className="surface-card space-y-4 p-6">
            <h2 className="text-xl font-semibold">Lanjutkan ujian</h2>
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

        <div className="surface-card p-6">
          <h2 className="text-xl font-semibold">Paket tersedia</h2>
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
                    <div className="mt-4">
                      {active ? (
                        <Link href={`/exam/${active.id}`} className={buttonClassName({ variant: "secondary" })}>
                          Lanjutkan simulasi
                        </Link>
                      ) : (
                        <StartSimulationForm packageId={pack.id} />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {user.role === "admin" ? (
          <Link href="/admin" className={buttonClassName({ variant: "outline" })}>
            Buka area administrator
          </Link>
        ) : null}
      </section>
    </div>
  );
}
