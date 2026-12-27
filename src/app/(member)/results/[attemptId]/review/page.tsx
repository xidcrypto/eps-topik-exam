import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";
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

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Tinjauan jawaban</h1>
          <p className="mt-1 text-muted-foreground">{result.attempt.packageTitle}</p>
        </div>
        <Link href={`/results/${attemptId}`} className={buttonClassName({ variant: "outline" })}>
          Ringkasan skor
        </Link>
      </div>

      <ol className="space-y-4">
        {questions.map((question, index) => {
          const answer = answers[question.id];
          const chosen = answer?.optionId;
          const correct = question.options.find((option) => "isCorrect" in option && option.isCorrect);
          const isCorrect = Boolean(chosen && correct && chosen === correct.id);
          return (
            <li key={question.id} className="surface-card space-y-3 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>Soal {index + 1}</Badge>
                <Badge tone={isCorrect ? "success" : "warning"}>{isCorrect ? "Benar" : "Salah / kosong"}</Badge>
                <span className="text-sm text-muted-foreground">{question.categoryName}</span>
              </div>
              {question.passage ? (
                <p className="rounded-lg bg-muted/40 p-3 text-sm whitespace-pre-wrap">{question.passage}</p>
              ) : null}
              <p className="whitespace-pre-wrap font-medium">{question.prompt}</p>
              <ul className="space-y-2">
                {question.options.map((option, optionIndex) => {
                  const label = String.fromCharCode(65 + optionIndex);
                  const isChosen = chosen === option.id;
                  const isKey = "isCorrect" in option && option.isCorrect;
                  return (
                    <li
                      key={option.id}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-sm",
                        isKey && "border-success/50 bg-success/10",
                        isChosen && !isKey && "border-destructive/40 bg-destructive/10",
                        !isKey && !isChosen && "border-border",
                      )}
                    >
                      <span className="font-semibold">{label}.</span> {option.text}
                      {isKey ? " · kunci" : ""}
                      {isChosen ? " · jawaban Anda" : ""}
                    </li>
                  );
                })}
              </ul>
              {"explanation" in question && question.explanation ? (
                <p className="text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">Pembahasan: </span>
                  {question.explanation}
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
