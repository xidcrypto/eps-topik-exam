import { notFound } from "next/navigation";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { PackageForm } from "@/components/admin/package-form";
import { Badge } from "@/components/ui/badge";
import { pageMetadata } from "@/lib/seo";
import { deletePackageAction } from "@/server/actions/content";
import { getPackageDetail, listQuestionsForPackage } from "@/server/services/content";
import { getSettingsGroup } from "@/server/services/settings";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return pageMetadata({ title: "Edit paket", path: `/admin/packages/${id}`, index: false });
}

export default async function EditPackagePage({ params, searchParams }: Props) {
  const { id } = await params;
  const query = await searchParams;
  const pack = await getPackageDetail(id);
  if (!pack) notFound();
  const [questions, exam] = await Promise.all([
    listQuestionsForPackage(pack.questions.map((item) => item.questionId)),
    getSettingsGroup("exam"),
  ]);
  const saved = query.saved === "1" || query.saved?.[0] === "1";

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Badge tone={pack.status === "published" ? "success" : "default"}>
            {pack.status === "published" ? "Terbit" : "Draf"}
          </Badge>
          {pack.deletedAt ? <Badge tone="warning">Sampah</Badge> : null}
          <h1 className="text-3xl font-bold">Edit paket</h1>
          {saved ? <p className="text-sm text-success" role="status">Perubahan disimpan.</p> : null}
        </div>
        <ConfirmSubmit
          action={deletePackageAction}
          fields={{ id: pack.id, restore: pack.deletedAt ? "1" : "" }}
          label={pack.deletedAt ? "Pulihkan" : "Hapus paket"}
          variant={pack.deletedAt ? "outline" : "danger"}
          message={pack.deletedAt ? "Pulihkan paket ini dari sampah?" : `Pindahkan paket “${pack.title}” ke sampah?`}
        />
      </div>
      <div className="surface-card p-5 sm:p-6">
        <PackageForm
          packageId={pack.id}
          trashed={Boolean(pack.deletedAt)}
          initial={{
            title: pack.title,
            description: pack.description,
            status: pack.status,
            config: pack.config,
            questionIds: pack.questions.map((item) => item.questionId),
          }}
          expected={{ reading: exam.defaultReadingQuestions, listening: exam.defaultListeningQuestions }}
          pickerTruncated={questions.truncated}
          questions={questions.rows}
        />
      </div>
    </section>
  );
}
