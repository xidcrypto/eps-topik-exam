import Link from "next/link";
import { BookOpen, FolderOpen, PlayCircle } from "lucide-react";
import { StartCategoryPracticeForm, StartPackageAttemptForm } from "@/components/exam/start-attempt-form";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { pageMetadata } from "@/lib/seo";
import { enforceActiveAttemptRedirect } from "@/components/exam/active-attempt-redirect";
import { requireUser } from "@/server/auth/session";
import { listPackages } from "@/server/services/content";
import { listActiveAttemptsForUser, listPracticeCategories } from "@/server/services/exam";

export const metadata = pageMetadata({
  title: "Mode latihan",
  description: "Latihan soal per kategori atau paket tanpa batas waktu.",
  path: "/practice",
  index: false,
});

function sectionName(section: string) {
  return section === "reading" ? "Membaca" : "Mendengar";
}

export default async function PracticePage() {
  const user = await requireUser();
  await enforceActiveAttemptRedirect(user.id, "/practice");
  const [categories, packages, active] = await Promise.all([
    listPracticeCategories(),
    listPackages({ status: "published" }),
    listActiveAttemptsForUser(user.id),
  ]);
  const activePractice = active.filter((row) => row.mode === "practice");

  return (
    <div className="min-h-full bg-background">
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <section className="space-y-3">
          <Badge tone="primary">Latihan</Badge>
          <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">Mode latihan</h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Tanpa batas waktu. Setelah memilih jawaban, soal dikunci dan pembahasan ditampilkan. Kunci jawaban tidak
            dikirim sebelum Anda menjawab.
          </p>
          <div className="hidden flex-wrap gap-2 lg:flex">
            <Link href="/dashboard" className={buttonClassName({ variant: "outline", size: "sm" })}>
              Dasbor
            </Link>
            <Link href="/history" className={buttonClassName({ variant: "outline", size: "sm" })}>
              Riwayat
            </Link>
          </div>
        </section>

        {activePractice.length ? (
          <section className="surface-card space-y-3 border-primary/20 p-6 shadow-[var(--shadow-lift)]">
            <div className="flex items-center gap-2 text-primary">
              <PlayCircle className="h-5 w-5" aria-hidden />
              <h2 className="text-xl font-semibold text-foreground">Lanjutkan latihan</h2>
            </div>
            <ul className="space-y-3">
              {activePractice.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/70 p-4"
                >
                  <p className="font-semibold">{row.packageTitle}</p>
                  <Link href={`/exam/${row.id}`} className={buttonClassName({ variant: "secondary" })}>
                    Lanjutkan
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="surface-card space-y-4 p-6">
          <div className="flex items-center gap-2 text-primary">
            <BookOpen className="h-5 w-5" aria-hidden />
            <h2 className="text-xl font-semibold text-foreground">Latihan per kategori</h2>
          </div>
          {categories.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-6 w-6" />}
              title="Belum ada soal terbit"
              description="Minta administrator memublikasikan soal per kategori."
            />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {categories.map((category) => (
                <li
                  key={category.id}
                  className="rounded-xl border border-border p-4 transition hover:shadow-[var(--shadow-xs)]"
                >
                  <p className="font-semibold">{category.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {sectionName(category.section)} · {Number(category.questionCount)} soal
                  </p>
                  <div className="mt-3">
                    <StartCategoryPracticeForm categoryId={category.id} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="surface-card space-y-4 p-6">
          <div className="flex items-center gap-2 text-primary">
            <FolderOpen className="h-5 w-5" aria-hidden />
            <h2 className="text-xl font-semibold text-foreground">Latihan paket (tanpa timer)</h2>
          </div>
          {packages.length === 0 ? (
            <EmptyState
              icon={<FolderOpen className="h-6 w-6" />}
              title="Belum ada paket terbit"
              description="Paket yang dipublikasikan admin akan muncul di sini."
            />
          ) : (
            <ul className="grid gap-3">
              {packages.map((pack) => (
                <li
                  key={pack.id}
                  className="rounded-xl border border-border p-4 transition hover:shadow-[var(--shadow-xs)]"
                >
                  <p className="font-semibold">{pack.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{Number(pack.questionCount)} soal</p>
                  <div className="mt-3">
                    <StartPackageAttemptForm
                      packageId={pack.id}
                      mode="practice"
                      label="Mulai latihan paket"
                      variant="outline"
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
