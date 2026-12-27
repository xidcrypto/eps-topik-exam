import { notFound } from "next/navigation";
import { PracticeDocument } from "@/components/results/practice-document";
import { formatInTimeZone } from "@/lib/datetime";
import { documentShell } from "@/lib/practice-document";
import { pageMetadata } from "@/lib/seo";
import { getAdminAttemptDetail } from "@/server/services/admin-reports";
import { getSettingsGroup } from "@/server/services/settings";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return pageMetadata({ title: "Cetak laporan", path: `/admin/results/${id}/print`, index: false });
}

export default async function AdminPrintReportPage({ params }: Props) {
  const { id } = await params;
  const [detail, general] = await Promise.all([getAdminAttemptDetail(id), getSettingsGroup("general")]);
  if (!detail) notFound();
  const tz = general.timezone;
  return (
    <PracticeDocument
      data={documentShell({
        kind: "report",
        siteName: general.siteName,
        learnerName: detail.user.name,
        packageTitle: detail.packageTitle,
        mode: detail.mode,
        status: detail.status,
        startedLabel: formatInTimeZone(detail.startedAt, tz),
        submittedLabel: detail.submittedAt ? formatInTimeZone(detail.submittedAt, tz) : null,
        scores: detail.scores,
        backHref: `/admin/results/${detail.id}`,
        extra: [
          { label: "Email", value: detail.user.email },
          { label: "Pelanggaran", value: String(detail.violationCount) },
          { label: "Jawaban benar", value: detail.scores ? String(detail.scores.correctCount) : "—" },
        ],
      })}
    />
  );
}
