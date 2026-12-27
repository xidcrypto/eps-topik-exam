import Link from "next/link";
import { StartCategoryPracticeForm, StartPackageAttemptForm } from "@/components/exam/start-attempt-form";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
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
  const [categories, packages, active] = await Promise.all([
    listPracticeCategories(),
    listPackages({ status: "published" }),
    listActiveAttemptsForUser(user.id),
  ]);
  const activePractice = active.filter((row) => row.mode === "practice");

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <section className="animate-fade-up space-y-3">
        <Badge tone="primary">Latihan</Badge>
        <h1 className="text-3xl font-bold tracking-tight">Mode latihan</h1>
        <p className="max-w-2xl text-muted-foreground">
          Tanpa batas waktu. Setelah memilih jawaban, soal dikunci dan pembahasan ditampilkan.
          Kunci jawaban tidak dikirim sebelum Anda menjawab.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard" className={buttonClassName({ variant: "outline", size: "sm" })}>
            Dasbor
          </Link>
          <Link href="/history" className={buttonClassName({ variant: "outline", size: "sm" })}>
            Riwayat
          </Link>
        </div>
      </section>

      {activePractice.length ? (
        <section className="surface-card space-y-3 p-6">
          <h2 className="text-xl font-semibold">Lanjutkan latihan</h2>
          <ul className="space-y-3">
            {activePractice.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4">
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
        <h2 className="text-xl font-semibold">Latihan per kategori</h2>
        {categories.length === 0 ? (
          <p className="text-muted-foreground">Belum ada soal terbit per kategori.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {categories.map((category) => (
              <li key={category.id} className="rounded-xl border border-border p-4">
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
        <h2 className="text-xl font-semibold">Latihan paket (tanpa timer)</h2>
        {packages.length === 0 ? (
          <p className="text-muted-foreground">Belum ada paket terbit.</p>
        ) : (
          <ul className="grid gap-3">
            {packages.map((pack) => (
              <li key={pack.id} className="rounded-xl border border-border p-4">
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
  );
}
