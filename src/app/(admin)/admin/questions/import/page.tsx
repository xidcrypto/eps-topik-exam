import { CsvImportForm } from "@/components/admin/csv-import-form";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Impor CSV",
  path: "/admin/questions/import",
  index: false,
});

export default function ImportQuestionsPage() {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Impor soal CSV</h1>
        <p className="mt-2 text-muted-foreground">Pratinjau per baris, lihat error, lalu impor sebagai draf.</p>
      </div>
      <CsvImportForm />
    </section>
  );
}
