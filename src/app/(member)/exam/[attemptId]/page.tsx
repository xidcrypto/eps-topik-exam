import { notFound, redirect } from "next/navigation";
import { ExamLockGuard } from "@/components/exam/exam-lock-guard";
import { ExamRulesScreen } from "@/components/exam/exam-rules";
import { ExamShell } from "@/components/exam/exam-shell";
import { pageMetadata } from "@/lib/seo";
import { requireUser } from "@/server/auth/session";
import { getAttemptForStudent } from "@/server/services/exam";

export const metadata = pageMetadata({
  title: "Ujian simulasi",
  description: "Simulasi ujian EPS-TOPIK berbatas waktu.",
  path: "/exam",
  index: false,
});

type PageProps = { params: Promise<{ attemptId: string }> };

export default async function ExamAttemptPage({ params }: PageProps) {
  const user = await requireUser();
  const { attemptId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) notFound();

  const result = await getAttemptForStudent(attemptId, user.id);
  if (!result.ok) {
    if (result.status === 404) notFound();
    if (result.status === 403) redirect("/dashboard");
    throw new Error(result.message);
  }

  if (result.attempt.status !== "in_progress") {
    redirect(`/results/${attemptId}`);
  }

  const attempt = result.attempt;

  if (attempt.lockEnabled && !attempt.lockConfirmed) {
    return <ExamRulesScreen attempt={attempt} />;
  }

  const shell = (
    <ExamShell
      key={`${attempt.id}-${attempt.currentSection}-${attempt.status}-${attempt.timerStarted}`}
      initial={attempt}
    />
  );

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-background">
      {attempt.lockEnabled ? <ExamLockGuard attempt={attempt}>{shell}</ExamLockGuard> : shell}
    </div>
  );
}
