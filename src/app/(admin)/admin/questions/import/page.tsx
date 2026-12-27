import { ImportWizard } from "@/components/admin/import-wizard";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Impor soal",
  path: "/admin/questions/import",
  index: false,
});

export default function ImportQuestionsPage() {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Impor soal</h1>
        <p className="mt-2 text-muted-foreground">Unggah CSV atau Excel, petakan kolom, periksa error, lalu impor sebagai draf.</p>
      </div>
      <ImportWizard />
    </section>
  );
}
