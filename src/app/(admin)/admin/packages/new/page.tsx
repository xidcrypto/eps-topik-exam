import { PackageForm } from "@/components/admin/package-form";
import { packageConfigFromExamSettings } from "@/lib/package-config";
import { pageMetadata } from "@/lib/seo";
import { listQuestions } from "@/server/services/content";
import { getSettingsGroup } from "@/server/services/settings";

export const metadata = pageMetadata({
  title: "Paket baru",
  path: "/admin/packages/new",
  index: false,
});

export default async function NewPackagePage() {
  const [questions, exam] = await Promise.all([
    listQuestions({ pageSize: 100 }),
    getSettingsGroup("exam"),
  ]);
  const defaults = packageConfigFromExamSettings(exam);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Paket baru</h1>
        <p className="mt-2 text-muted-foreground">
          Nilai awal diambil dari Pengaturan → Ujian. Perubahan di sini hanya berlaku untuk paket ini.
        </p>
      </div>
      <div className="surface-card p-5 sm:p-6">
        <PackageForm
          initial={{ config: defaults }}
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
