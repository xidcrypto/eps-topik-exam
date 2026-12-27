"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type ReviewQuestion = {
  id: string;
  index: number;
  section: string;
  categoryName: string;
  prompt: string;
  passage: string | null;
  explanation: string | null;
  isCorrect: boolean;
  unanswered: boolean;
  options: Array<{
    id: string;
    text: string | null;
    isKey: boolean;
    isChosen: boolean;
    imageId: string | null;
  }>;
};

const filters = [
  { id: "all", label: "Semua" },
  { id: "wrong", label: "Salah" },
  { id: "correct", label: "Benar" },
  { id: "empty", label: "Kosong" },
  { id: "reading", label: "Membaca" },
  { id: "listening", label: "Mendengar" },
] as const;

type FilterId = (typeof filters)[number]["id"];

export function ReviewFilters({ questions }: { questions: ReviewQuestion[] }) {
  const [filter, setFilter] = useState<FilterId>("all");

  const visible = useMemo(() => {
    return questions.filter((q) => {
      switch (filter) {
        case "wrong":
          return !q.isCorrect && !q.unanswered;
        case "correct":
          return q.isCorrect;
        case "empty":
          return q.unanswered;
        case "reading":
          return q.section === "reading";
        case "listening":
          return q.section === "listening";
        default:
          return true;
      }
    });
  }, [filter, questions]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter tinjauan">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            className={cn(
              "min-h-10 rounded-full border px-3 text-sm font-semibold transition",
              filter === item.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card hover:bg-muted",
            )}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <p className="text-sm text-muted-foreground">
        Menampilkan {visible.length} dari {questions.length} soal
      </p>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Tidak ada soal pada filter ini.
        </p>
      ) : (
        <ol className="space-y-4">
          {visible.map((question) => (
            <li key={question.id} className="surface-card space-y-3 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>Soal {question.index}</Badge>
                <Badge tone={question.isCorrect ? "success" : "warning"}>
                  {question.unanswered ? "Kosong" : question.isCorrect ? "Benar" : "Salah"}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  {question.section === "reading" ? "Membaca" : "Mendengar"} · {question.categoryName}
                </span>
              </div>
              {question.passage ? (
                <p className="exam-passage rounded-lg bg-muted/40 p-3 text-sm whitespace-pre-wrap" lang="ko">
                  {question.passage}
                </p>
              ) : null}
              <p className="exam-prompt whitespace-pre-wrap font-medium" lang="ko">
                {question.prompt}
              </p>
              <ul className="space-y-2">
                {question.options.map((option, optionIndex) => {
                  const label = String.fromCharCode(65 + optionIndex);
                  return (
                    <li
                      key={option.id}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-sm",
                        option.isKey && "border-success/50 bg-success/10",
                        option.isChosen && !option.isKey && "border-destructive/40 bg-destructive/10",
                        !option.isKey && !option.isChosen && "border-border",
                      )}
                    >
                      <span className="font-semibold">{label}.</span>{" "}
                      <span className="exam-option-text" lang="ko">
                        {option.text}
                      </span>
                      {option.isKey ? " · kunci" : ""}
                      {option.isChosen ? " · jawaban Anda" : ""}
                      {option.imageId ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={`/api/media/${option.imageId}`}
                          alt={`Pilihan ${label}`}
                          className="mt-2 max-h-36 rounded-lg border object-contain"
                        />
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              {question.explanation ? (
                <p className="text-sm text-muted-foreground" lang="ko">
                  <span className="font-semibold text-foreground">Pembahasan: </span>
                  {question.explanation}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
