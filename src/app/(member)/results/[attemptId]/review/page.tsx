import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ReviewFilters } from "@/components/results/review-filters";
import { buttonClassName } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { requireUser } from "@/server/auth/session";
import { getAttemptForStudent } from "@/server/services/exam";

export const metadata = pageMetadata({
  title: "Tinjauan jawaban",
  description: "Tinjauan soal dan kunci setelah ujian selesai.",
  path: "/results",
  index: false,
});

type PageProps = { params: Promise<{ attemptId: string }> };

export default async function ReviewPage({ params }: PageProps) {
  const user = await requireUser();
  const { attemptId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) notFound();

  const result = await getAttemptForStudent(attemptId, user.id);
  if (!result.ok) {
    if (result.status === 404) notFound();
    if (result.status === 403) redirect("/dashboard");
    throw new Error(result.message);
  }

  if (result.attempt.status === "in_progress") {
    redirect(`/exam/${attemptId}`);
  }

  const { questions, answers } = result.attempt;

  const reviewItems = questions.map((question, index) => {
    const answer = answers[question.id];
    const chosen = answer?.optionId ?? null;
    const correct = question.options.find((option) => "isCorrect" in option && option.isCorrect);
    const unanswered = !chosen;
    const isCorrect = Boolean(chosen && correct && chosen === correct.id);
    return {
      id: question.id,
      index: index + 1,
      section: question.section,
      categoryName: question.categoryName,
      prompt: question.prompt,
      passage: question.passage ?? null,
      explanation: "explanation" in question && question.explanation ? question.explanation : null,
      isCorrect,
      unanswered,
      flagged: Boolean(answer?.flagged),
      options: question.options.map((option) => ({
        id: option.id,
        text: option.text,
        isKey: Boolean("isCorrect" in option && option.isCorrect),
        isChosen: chosen === option.id,
        imageId: option.imageId ?? null,
      })),
    };
  });

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tinjauan jawaban</h1>
          <p className="mt-1 text-muted-foreground">{result.attempt.packageTitle}</p>
        </div>
        <Link href={`/results/${attemptId}`} className={buttonClassName({ variant: "outline" })}>
          Ringkasan skor
        </Link>
      </div>

      <ReviewFilters questions={reviewItems} />
    </div>
  );
}
