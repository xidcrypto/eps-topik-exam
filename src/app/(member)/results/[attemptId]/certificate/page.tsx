import { notFound, redirect } from "next/navigation";
import { PracticeDocument } from "@/components/results/practice-document";
import { formatInTimeZone } from "@/lib/datetime";
import { documentShell } from "@/lib/practice-document";
import { pageMetadata } from "@/lib/seo";
import { requireUser } from "@/server/auth/session";
import { getAttemptForStudent } from "@/server/services/exam";
import { getSettingsGroup } from "@/server/services/settings";

type Props = { params: Promise<{ attemptId: string }> };

export async function generateMetadata({ params }: Props) {
  const { attemptId } = await params;
  return pageMetadata({ title: "Sertifikat latihan", path: `/results/${attemptId}/certificate`, index: false });
}

export default async function MemberCertificatePage({ params }: Props) {
  const user = await requireUser();
  const { attemptId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) notFound();
  const [result, general] = await Promise.all([
    getAttemptForStudent(attemptId, user.id),
    getSettingsGroup("general"),
  ]);
  if (!result.ok) {
    if (result.status === 404) notFound();
    redirect("/dashboard");
  }
  if (result.attempt.status === "in_progress") redirect(`/exam/${attemptId}`);
  const attempt = result.attempt;
  return (
    <PracticeDocument
      data={documentShell({
        kind: "certificate",
        siteName: general.siteName,
        learnerName: user.name,
        packageTitle: attempt.packageTitle,
        mode: attempt.mode,
        status: attempt.status,
        startedLabel: formatInTimeZone(attempt.startedAt, general.timezone),
        submittedLabel: attempt.submittedAt ? formatInTimeZone(attempt.submittedAt, general.timezone) : null,
        scores: attempt.scores,
        backHref: `/results/${attemptId}`,
      })}
    />
  );
}
