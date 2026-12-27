import { PackageForm } from "@/components/admin/package-form";
import { pageMetadata } from "@/lib/seo";
import { listQuestions } from "@/server/services/content";

export const metadata = pageMetadata({
  title: "Paket baru",
  path: "/admin/packages/new",
  index: false,
});

export default async function NewPackagePage() {
  const questions = await listQuestions({ pageSize: 100 });
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Paket baru</h1>
        <p className="mt-2 text-muted-foreground">Atur konfigurasi ujian tanpa mengunci angka di kode.</p>
      </div>
      <div className="surface-card p-5 sm:p-6">
        <PackageForm
          questions={questions.rows.map((row) => ({
            id: row.id,
            prompt: row.prompt,
            section: row.section,
            status: row.status,
            categoryName: row.categoryName,
          }))}
        />
      </div>
    </section>
  );
}
