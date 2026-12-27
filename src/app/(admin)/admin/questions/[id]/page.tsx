import { notFound } from "next/navigation";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { QuestionForm } from "@/components/admin/question-form";
import { Badge } from "@/components/ui/badge";
import { pageMetadata } from "@/lib/seo";
import { deleteQuestionAction } from "@/server/actions/content";
import { getQuestionDetail, listCategories } from "@/server/services/content";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return pageMetadata({ title: "Edit soal", path: `/admin/questions/${id}`, index: false });
}

export default async function EditQuestionPage({ params, searchParams }: Props) {
  const { id } = await params;
  const query = await searchParams;
  const [question, categories] = await Promise.all([getQuestionDetail(id), listCategories()]);
  if (!question) notFound();
  const saved = query.saved === "1" || query.saved?.[0] === "1";

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={question.status === "published" ? "success" : "default"}>
              {question.status === "published" ? "Terbit" : "Draf"}
            </Badge>
            <Badge tone={question.section === "reading" ? "primary" : "warning"}>
              {question.section === "reading" ? "Membaca" : "Mendengar"}
            </Badge>
          </div>
          <h1 className="text-3xl font-bold">Edit soal</h1>
          <p className="text-sm text-muted-foreground">Kategori: {question.categoryName}</p>
          {saved ? <p className="text-sm text-success" role="status">Perubahan disimpan.</p> : null}
        </div>
        <ConfirmSubmit
          action={deleteQuestionAction}
          fields={{ id: question.id }}
          label="Hapus soal"
          message="Hapus soal ini secara permanen?"
        />
      </div>
      <div className="surface-card p-5 sm:p-6">
        <QuestionForm
          questionId={question.id}
          categories={categories}
          initial={{
            categoryId: question.categoryId,
            prompt: question.prompt,
            passage: question.passage,
            explanation: question.explanation,
            imageId: question.imageId,
            audioId: question.audioId,
            status: question.status,
            options: question.options,
          }}
        />
      </div>
      {(question.imageId || question.audioId) ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {question.imageId ? (
            <div className="surface-card p-4">
              <p className="mb-3 text-sm font-medium">Pratinjau gambar</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/media/${question.imageId}`} alt="Pratinjau soal" className="max-h-64 rounded-lg border border-border object-contain" />
            </div>
          ) : null}
          {question.audioId ? (
            <div className="surface-card p-4">
              <p className="mb-3 text-sm font-medium">Pratinjau audio</p>
              <audio controls preload="none" className="w-full" src={`/api/media/${question.audioId}`}>
                Browser Anda tidak mendukung audio.
              </audio>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
