import { notFound } from "next/navigation";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { QuestionForm } from "@/components/admin/question-form";
import { QuestionHistory } from "@/components/admin/question-history";
import { Badge } from "@/components/ui/badge";
import { formatInTimeZone } from "@/lib/datetime";
import { pageMetadata } from "@/lib/seo";
import { deleteQuestionAction, duplicateQuestionAction } from "@/server/actions/content";
import { getQuestionDetail, listCategories, listQuestionRevisions } from "@/server/services/content";
import { getSettingsGroup } from "@/server/services/settings";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return pageMetadata({ title: "Edit soal", path: `/admin/questions/${id}`, index: false });
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function EditQuestionPage({ params, searchParams }: Props) {
  const { id } = await params;
  const query = await searchParams;
  const [question, categories, revisions, general] = await Promise.all([
    getQuestionDetail(id),
    listCategories(),
    listQuestionRevisions(id),
    getSettingsGroup("general"),
  ]);
  if (!question) notFound();
  const saved = first(query.saved) === "1";
  const duplicated = first(query.duplicated) === "1";
  const restored = first(query.restored) === "1";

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
            {question.deletedAt ? <Badge tone="warning">Sampah</Badge> : null}
          </div>
          <h1 className="text-3xl font-bold">Edit soal</h1>
          <p className="text-sm text-muted-foreground">Kategori: {question.categoryName}</p>
          {saved ? <p className="text-sm text-success" role="status">Perubahan disimpan.</p> : null}
          {duplicated ? <p className="text-sm text-success" role="status">Salinan draf dibuat. Soal asli tidak berubah.</p> : null}
          {restored ? <p className="text-sm text-success" role="status">Versi dipulihkan. Riwayat sebelumnya tetap ada.</p> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <ConfirmSubmit
            action={duplicateQuestionAction}
            fields={{ id: question.id }}
            label="Duplikat"
            variant="outline"
            message="Buat salinan draf dari soal ini?"
          />
          <ConfirmSubmit
            action={deleteQuestionAction}
            fields={{ id: question.id, restore: question.deletedAt ? "1" : "" }}
            label={question.deletedAt ? "Pulihkan" : "Hapus soal"}
            variant={question.deletedAt ? "outline" : "danger"}
            message={question.deletedAt ? "Pulihkan soal ini dari sampah?" : "Pindahkan soal ini ke sampah?"}
          />
        </div>
      </div>
      <QuestionForm
        questionId={question.id}
        trashed={Boolean(question.deletedAt)}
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
      <QuestionHistory
        questionId={question.id}
        revisions={revisions.map((revision) => ({
          id: revision.id,
          createdLabel: formatInTimeZone(revision.createdAt, general.timezone),
          actorName: revision.actorName ?? "Admin",
          status: revision.status,
          prompt: revision.prompt,
        }))}
      />
    </section>
  );
}
