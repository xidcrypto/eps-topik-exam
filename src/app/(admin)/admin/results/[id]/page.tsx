import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { formatInTimeZone } from "@/lib/datetime";
import { pageMetadata } from "@/lib/seo";
import { adminForceEndAttemptAction, adminResetAttemptAction } from "@/server/actions/admin-attempts";
import { getSettingsGroup } from "@/server/services/settings";
import { getAdminAttemptDetail } from "@/server/services/admin-reports";

export const metadata = pageMetadata({
  title: "Detail hasil",
  path: "/admin/results",
  index: false,
});

type PageProps = { params: Promise<{ id: string }> };

export default async function AdminResultDetailPage({ params }: PageProps) {
  const { id } = await params;
  const [detail, general] = await Promise.all([getAdminAttemptDetail(id), getSettingsGroup("general")]);
  if (!detail) notFound();
  const tz = general.timezone;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <Badge tone="primary">Detail percobaan</Badge>
          <h1 className="text-3xl font-bold tracking-tight">{detail.packageTitle}</h1>
          <p className="text-muted-foreground">
            {detail.user.name} · {detail.user.email} · {detail.mode} · {detail.status}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/admin/results/${detail.id}/print`} className={buttonClassName({ variant: "outline" })}>
            Cetak laporan
          </Link>
          <Link href={`/admin/results/${detail.id}/certificate`} className={buttonClassName({ variant: "outline" })}>
            Sertifikat latihan
          </Link>
          <Link href="/admin/results" className={buttonClassName({ variant: "ghost" })}>
            Kembali
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card p-4">
          <p className="text-sm text-muted-foreground">Skor</p>
          <p className="text-2xl font-bold">
            {detail.scores ? `${detail.scores.total} / ${detail.scores.maxTotal}` : "—"}
          </p>
        </div>
        <div className="surface-card p-4">
          <p className="text-sm text-muted-foreground">Hasil</p>
          <p className="text-2xl font-bold">
            {detail.scores ? (detail.scores.passed ? "Lulus" : "Tidak lulus") : "—"}
          </p>
        </div>
        <div className="surface-card p-4">
          <p className="text-sm text-muted-foreground">Mulai</p>
          <p className="text-sm font-semibold">{formatInTimeZone(detail.startedAt, tz)}</p>
        </div>
        <div className="surface-card p-4">
          <p className="text-sm text-muted-foreground">Selesai</p>
          <p className="text-sm font-semibold">{formatInTimeZone(detail.submittedAt, tz)}</p>
        </div>
      </div>

      <div className="surface-card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Kunci ujian & pelanggaran</h2>
            <p className="text-sm text-muted-foreground">
              Kunci {detail.lockEnabled ? "aktif" : "nonaktif"} · perangkat{" "}
              {detail.deviceBound ? "terikat" : "belum"} · {detail.violationCount} pelanggaran
            </p>
          </div>
          {detail.status === "in_progress" ? (
            <div className="flex flex-wrap gap-2">
              <ConfirmSubmit
                action={adminForceEndAttemptAction}
                label="Paksa selesai"
                message="Paksa mengakhiri sesi ini dan hitung skor sekarang?"
                fields={{ attemptId: detail.id }}
              />
              <ConfirmSubmit
                action={adminResetAttemptAction}
                label="Reset sesi"
                message="Hapus jawaban, pelanggaran, dan ikatan perangkat? Peserta harus konfirmasi aturan lagi."
                variant="outline"
                fields={{ attemptId: detail.id }}
              />
            </div>
          ) : null}
        </div>
        {detail.violations.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada log pelanggaran.</p>
        ) : (
          <ul className="max-h-56 space-y-2 overflow-y-auto text-sm">
            {detail.violations.map((v, i) => (
              <li key={`${v.at}-${i}`} className="rounded-lg border border-border px-3 py-2">
                <span className="font-medium">{v.type}</span>
                <span className="text-muted-foreground"> · {formatInTimeZone(v.at, tz)}</span>
                {v.detail ? <span className="text-muted-foreground"> · {v.detail}</span> : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-4">
        {detail.questions.map((q) => (
          <article key={q.questionId} className="surface-card space-y-3 p-5">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge tone={q.isCorrect ? "success" : "warning"}>
                #{q.position} · {q.section} · {q.isCorrect ? "Benar" : "Salah / kosong"}
              </Badge>
              <span className="text-muted-foreground">{q.categoryName}</span>
              {q.flagged ? <span className="text-warning">Ditandai ragu</span> : null}
            </div>
            <p className="whitespace-pre-wrap font-medium">{q.prompt}</p>
            {q.passage ? <p className="whitespace-pre-wrap text-sm text-muted-foreground">{q.passage}</p> : null}
            <ul className="grid gap-1 text-sm sm:grid-cols-2">
              {q.options.map((o) => (
                <li
                  key={o.id}
                  className={
                    o.isCorrect
                      ? "rounded-lg border border-success/40 bg-success/10 px-3 py-2"
                      : o.id === q.chosenOptionId
                        ? "rounded-lg border border-warning/40 bg-warning/10 px-3 py-2"
                        : "rounded-lg border border-border px-3 py-2"
                  }
                >
                  {o.position}. {o.text ?? "(gambar)"}
                  {o.isCorrect ? " ✓" : ""}
                  {o.id === q.chosenOptionId && !o.isCorrect ? " (dipilih)" : ""}
                </li>
              ))}
            </ul>
            {q.explanation ? (
              <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                <strong>Pembahasan:</strong> {q.explanation}
              </p>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
