import Link from "next/link";
import { formatIdNumber } from "@/lib/format-id";
import type { AttemptScores } from "@/lib/scoring";
import { buttonClassName } from "@/components/ui/button";
import { PrintButton } from "@/components/results/print-button";

export type PracticeDocumentData = {
  kind: "report" | "certificate";
  siteName: string;
  learnerName: string;
  packageTitle: string;
  modeLabel: string;
  statusLabel: string;
  startedLabel: string;
  submittedLabel: string;
  scores: AttemptScores | null;
  sections: Array<{ name: string; got: number; max: number }>;
  backHref: string;
  extra?: Array<{ label: string; value: string }>;
};

export function PracticeDocument({ data }: { data: PracticeDocumentData }) {
  const certificate = data.kind === "certificate";
  const scores = data.scores;
  return (
    <article className="print-sheet mx-auto max-w-3xl space-y-6 rounded-2xl border border-border bg-white p-6 text-slate-900 sm:p-8">
      <div className="no-print flex flex-wrap gap-2">
        <PrintButton label={certificate ? "Cetak sertifikat" : "Cetak laporan"} />
        <Link href={data.backHref} className={buttonClassName({ variant: "ghost" })}>Kembali</Link>
      </div>
      <p className="rounded-lg border-2 border-amber-700 px-3 py-2 text-sm font-bold tracking-wide text-amber-900">
        {certificate ? "BUKAN SERTIFIKAT RESMI" : "BUKAN LAPORAN RESMI"}
      </p>
      <header className="space-y-1 border-b border-slate-200 pb-4">
        <p className="text-sm font-semibold text-slate-600">{data.siteName}</p>
        <h1 className="text-3xl font-bold">{certificate ? "Sertifikat latihan" : "Laporan hasil latihan"}</h1>
        <p className="text-sm text-slate-600">Dokumen ini hanya untuk latihan. Bukan hasil EPS-TOPIK atau HRD Korea.</p>
      </header>
      <div className="space-y-1">
        <p className="text-sm text-slate-600">Nama peserta</p>
        <p className="text-2xl font-bold">{data.learnerName}</p>
      </div>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-slate-600">Paket</dt>
          <dd className="font-medium">{data.packageTitle}</dd>
        </div>
        <div>
          <dt className="text-slate-600">Mode</dt>
          <dd className="font-medium">{data.modeLabel}</dd>
        </div>
        <div>
          <dt className="text-slate-600">Status</dt>
          <dd className="font-medium">{data.statusLabel}</dd>
        </div>
        <div>
          <dt className="text-slate-600">Selesai</dt>
          <dd className="font-medium">{data.submittedLabel}</dd>
        </div>
      </dl>
      {scores ? (
        <div className="rounded-xl border border-slate-200 p-4">
          <p className="text-sm text-slate-600">Skor latihan</p>
          <p className="text-4xl font-bold tabular-nums">
            {formatIdNumber(scores.total, 1)}
            <span className="text-xl font-medium text-slate-600"> / {formatIdNumber(scores.maxTotal, 1)}</span>
          </p>
          <p className="mt-1 text-lg font-semibold">{scores.passed ? "Lulus ambang latihan" : "Belum lulus ambang latihan"}</p>
          <p className="text-sm text-slate-600">Ambang di situs ini: {formatIdNumber(scores.passingScore, 1)}. Seleksi resmi juga bergantung pada ranking dan kuota.</p>
        </div>
      ) : (
        <p className="text-sm text-slate-600">Skor belum tersedia. Dokumen ini hanya untuk percobaan yang sudah selesai.</p>
      )}
      {data.sections.length ? (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200">
              <th className="py-2 font-medium">Bagian</th>
              <th className="py-2 font-medium">Skor</th>
            </tr>
          </thead>
          <tbody>
            {data.sections.map((section) => (
              <tr key={section.name} className="border-b border-slate-100">
                <td className="py-2">{section.name}</td>
                <td className="py-2 tabular-nums">{formatIdNumber(section.got, 1)} / {formatIdNumber(section.max, 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {data.extra?.length ? (
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          {data.extra.map((item) => (
            <div key={item.label}>
              <dt className="text-slate-600">{item.label}</dt>
              <dd className="font-medium">{item.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <p className="text-xs text-slate-500">Mulai: {data.startedLabel}. Dicetak dari latihan, bukan dari lembaga resmi.</p>
    </article>
  );
}
