import { QuestionForm } from "@/components/admin/question-form";
import { pageMetadata } from "@/lib/seo";
import { listCategories } from "@/server/services/content";

export const metadata = pageMetadata({
  title: "Soal baru",
  path: "/admin/questions/new",
  index: false,
});

export default async function NewQuestionPage() {
  const categories = await listCategories();
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Soal baru</h1>
        <p className="mt-2 text-muted-foreground">Konten soal dalam bahasa Korea. Antarmuka admin berbahasa Indonesia.</p>
      </div>
      {categories.length === 0 ? (
        <p className="rounded-xl border border-border p-4 text-sm">Buat kategori terlebih dulu di menu Kategori.</p>
      ) : (
        <div className="surface-card p-5 sm:p-6">
          <QuestionForm categories={categories} />
        </div>
      )}
    </section>
  );
}
