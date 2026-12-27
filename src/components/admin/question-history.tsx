import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { Badge } from "@/components/ui/badge";
import { restoreQuestionRevisionAction } from "@/server/actions/content";

export type QuestionRevisionItem = {
  id: string;
  createdLabel: string;
  actorName: string;
  status: "draft" | "published";
  prompt: string;
};

export function QuestionHistory({
  questionId,
  revisions,
}: {
  questionId: string;
  revisions: QuestionRevisionItem[];
}) {
  return (
    <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <div>
        <h2 className="text-lg font-semibold">Riwayat versi</h2>
        <p className="text-sm text-muted-foreground">Memulihkan menulis versi baru. Riwayat lama tidak dihapus. Versi dari simpan otomatis muncul setelah halaman dimuat ulang.</p>
      </div>
      {revisions.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada versi tersimpan.</p>
      ) : (
        <ol className="space-y-3">
          {revisions.map((revision, index) => (
            <li key={revision.id} className="flex flex-wrap items-start justify-between gap-3 border-t border-border pt-3 first:border-t-0 first:pt-0">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={index === 0 ? "primary" : "default"}>{index === 0 ? "Terbaru" : `Versi ${revisions.length - index}`}</Badge>
                  <Badge tone={revision.status === "published" ? "success" : "default"}>
                    {revision.status === "published" ? "Terbit" : "Draf"}
                  </Badge>
                </div>
                <p className="text-sm font-medium">{revision.createdLabel}</p>
                <p className="text-xs text-muted-foreground">{revision.actorName}</p>
                <p className="line-clamp-2 text-sm" lang="ko">{revision.prompt}</p>
              </div>
              {index === 0 ? null : (
                <ConfirmSubmit
                  action={restoreQuestionRevisionAction}
                  fields={{ id: questionId, revisionId: revision.id }}
                  label="Pulihkan"
                  variant="outline"
                  message="Pulihkan soal ke versi ini? Isi saat ini tetap ada di riwayat."
                />
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
