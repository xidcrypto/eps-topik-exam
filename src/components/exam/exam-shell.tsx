"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  completeSectionAction,
  recordAudioPlayAction,
  saveAnswerAction,
  submitAttemptAction,
} from "@/server/actions/exam";
import type { ClientExamAnswer, ClientExamQuestion, StudentAttemptView } from "@/lib/exam-types";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClassName } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function formatMs(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function sectionLabel(section: string) {
  return section === "reading" ? "Membaca (읽기)" : "Mendengar (듣기)";
}

/**
 * Interactive exam UI. Parent should remount with a key when server section/status changes
 * so local answer drafts reset cleanly without effect-driven setState.
 */
export function ExamShell({ initial }: { initial: StudentAttemptView }) {
  const [localAnswers, setLocalAnswers] = useState<Record<string, ClientExamAnswer>>({});
  const [currentId, setCurrentId] = useState(() => {
    const sectionQuestions = initial.questions.filter((q) =>
      initial.status === "in_progress" && initial.currentSection ? q.section === initial.currentSection : true,
    );
    return sectionQuestions[0]?.id ?? initial.questions[0]?.id ?? "";
  });
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<HTMLParagraphElement | null>(null);
  const reloadedRef = useRef(false);

  const answers = useMemo(
    () => ({ ...initial.answers, ...localAnswers }),
    [initial.answers, localAnswers],
  );

  const sectionQuestions = useMemo(() => {
    if (initial.status !== "in_progress" || !initial.currentSection) return initial.questions;
    return initial.questions.filter((q) => q.section === initial.currentSection);
  }, [initial]);

  const current = sectionQuestions.find((q) => q.id === currentId) ?? sectionQuestions[0];
  const currentAnswer = current ? answers[current.id] : undefined;

  // Browser timer is display-only: mutate the timer DOM node from the server deadline.
  useEffect(() => {
    const el = timerRef.current;
    if (!el || !initial.sectionDeadline || initial.status !== "in_progress") {
      return;
    }

    const deadlineMs = new Date(initial.sectionDeadline).getTime();
    const serverOffset = new Date(initial.serverNow).getTime() - Date.now();

    const tick = () => {
      const remaining = Math.max(0, deadlineMs - (Date.now() + serverOffset));
      el.textContent = formatMs(remaining);
      el.classList.toggle("text-destructive", remaining <= 60_000);
      el.classList.toggle("text-foreground", remaining > 60_000);
      if (remaining === 0 && initial.mode === "simulation" && !reloadedRef.current) {
        reloadedRef.current = true;
        window.location.reload();
      }
    };

    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [initial.sectionDeadline, initial.serverNow, initial.status, initial.mode]);

  const persist = useCallback(
    async (patch: { questionId: string; optionId?: string | null; flagged?: boolean }) => {
      const result = await saveAnswerAction({
        attemptId: initial.id,
        questionId: patch.questionId,
        optionId: patch.optionId,
        flagged: patch.flagged,
      });
      if (!result.ok) {
        setSaveMessage(result.message ?? "Gagal menyimpan.");
        return false;
      }
      setSaveMessage("Tersimpan");
      setLocalAnswers((prev) => {
        const base = prev[patch.questionId] ?? initial.answers[patch.questionId];
        return {
          ...prev,
          [patch.questionId]: {
            optionId: patch.optionId === undefined ? base?.optionId ?? null : patch.optionId,
            flagged: patch.flagged === undefined ? base?.flagged ?? false : patch.flagged,
            audioPlays: base?.audioPlays ?? 0,
            locked: base?.locked ?? false,
            updatedAt: result.updatedAt ?? new Date().toISOString(),
          },
        };
      });
      return true;
    },
    [initial.id, initial.answers],
  );

  const onSelectOption = (question: ClientExamQuestion, optionId: string) => {
    setLocalAnswers((prev) => {
      const base = prev[question.id] ?? initial.answers[question.id];
      return {
        ...prev,
        [question.id]: {
          optionId,
          flagged: base?.flagged ?? false,
          audioPlays: base?.audioPlays ?? 0,
          locked: base?.locked ?? false,
          updatedAt: new Date().toISOString(),
        },
      };
    });
    startTransition(async () => {
      await persist({ questionId: question.id, optionId });
    });
  };

  const onToggleFlag = (questionId: string) => {
    const next = !(answers[questionId]?.flagged ?? false);
    setLocalAnswers((prev) => {
      const base = prev[questionId] ?? initial.answers[questionId];
      return {
        ...prev,
        [questionId]: {
          optionId: base?.optionId ?? null,
          flagged: next,
          audioPlays: base?.audioPlays ?? 0,
          locked: base?.locked ?? false,
          updatedAt: new Date().toISOString(),
        },
      };
    });
    startTransition(async () => {
      await persist({ questionId, flagged: next });
    });
  };

  const onPlayAudio = async (question: ClientExamQuestion) => {
    if (!question.audioId) return;
    const result = await recordAudioPlayAction({ attemptId: initial.id, questionId: question.id });
    if (!result.ok) {
      setSaveMessage(result.message ?? "Audio tidak dapat diputar.");
      return;
    }
    setLocalAnswers((prev) => {
      const base = prev[question.id] ?? initial.answers[question.id];
      return {
        ...prev,
        [question.id]: {
          optionId: base?.optionId ?? null,
          flagged: base?.flagged ?? false,
          audioPlays: result.audioPlays ?? (base?.audioPlays ?? 0) + 1,
          locked: base?.locked ?? false,
          updatedAt: new Date().toISOString(),
        },
      };
    });
    const el = audioRef.current;
    if (el) {
      el.src = `/api/media/${question.audioId}`;
      void el.play().catch(() => {
        setSaveMessage("Browser memblokir audio. Ketuk lagi untuk memutar.");
      });
    }
  };

  const answeredInSection = sectionQuestions.filter((q) => answers[q.id]?.optionId).length;
  const flaggedInSection = sectionQuestions.filter((q) => answers[q.id]?.flagged).length;
  const isLastSection =
    initial.currentSection != null &&
    initial.sectionOrder[initial.sectionOrder.length - 1] === initial.currentSection;

  if (!current) {
    return (
      <section className="surface-card mx-auto max-w-3xl p-6">
        <p>Tidak ada soal pada bagian ini.</p>
      </section>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row">
      <audio ref={audioRef} preload="none" className="hidden" />

      <aside className="order-2 space-y-4 lg:order-1 lg:w-64 lg:shrink-0">
        <div className="surface-card space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="primary">Simulasi</Badge>
            {initial.currentSection ? <Badge>{sectionLabel(initial.currentSection)}</Badge> : null}
          </div>
          <p className="text-sm font-semibold leading-snug">{initial.packageTitle}</p>
          {initial.sectionDeadline && initial.status === "in_progress" ? (
            <p
              ref={timerRef}
              className="font-mono text-2xl font-bold tabular-nums text-foreground"
              aria-live="polite"
            >
              …
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Tanpa batas waktu bagian</p>
          )}
          <p className="text-xs text-muted-foreground">
            Timer tampilan saja. Batas waktu dihitung di server.
          </p>
          <p className="text-sm text-muted-foreground">
            Dijawab {answeredInSection}/{sectionQuestions.length}
            {flaggedInSection ? ` · ragu ${flaggedInSection}` : ""}
          </p>
          {saveMessage ? (
            <p className="text-xs text-muted-foreground" role="status">
              {saveMessage}
            </p>
          ) : null}
        </div>

        <nav aria-label="Navigator soal" className="surface-card p-4">
          <p className="mb-3 text-sm font-semibold">Navigator</p>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-4">
            {sectionQuestions.map((question, index) => {
              const answer = answers[question.id];
              const active = question.id === current.id;
              return (
                <button
                  key={question.id}
                  type="button"
                  className={cn(
                    "min-h-11 rounded-lg border text-sm font-semibold transition",
                    active && "border-primary bg-primary text-primary-foreground",
                    !active && answer?.optionId && "border-success/40 bg-success/10 text-success",
                    !active && answer?.flagged && !answer.optionId && "border-warning/50 bg-warning/10 text-warning",
                    !active && !answer?.optionId && !answer?.flagged && "border-border bg-card hover:bg-muted",
                  )}
                  onClick={() => setCurrentId(question.id)}
                  aria-current={active ? "true" : undefined}
                  aria-label={`Soal ${index + 1}${answer?.optionId ? ", sudah dijawab" : ""}${answer?.flagged ? ", ditandai ragu" : ""}`}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="surface-card space-y-3 p-4">
          {!isLastSection ? (
            <form action={completeSectionAction}>
              <input type="hidden" name="attemptId" value={initial.id} />
              <Button type="submit" variant="secondary" className="w-full" disabled={pending}>
                Selesai bagian ini
              </Button>
            </form>
          ) : null}
          <form
            action={submitAttemptAction}
            onSubmit={(event) => {
              if (!window.confirm("Kirim seluruh ujian sekarang? Jawaban tidak dapat diubah setelah dikirim.")) {
                event.preventDefault();
              }
            }}
          >
            <input type="hidden" name="attemptId" value={initial.id} />
            <Button type="submit" className="w-full" disabled={pending}>
              {isLastSection ? "Kirim ujian" : "Kirim seluruh ujian"}
            </Button>
          </form>
        </div>
      </aside>

      <section className="order-1 min-w-0 flex-1 space-y-4 lg:order-2">
        <article className="surface-card animate-fade-up space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">
                Soal {sectionQuestions.findIndex((q) => q.id === current.id) + 1} dari {sectionQuestions.length}
                {" · "}
                {current.categoryName}
              </p>
              <h1 className="mt-1 text-lg font-semibold sm:text-xl">Pertanyaan</h1>
            </div>
            <button
              type="button"
              className={buttonClassName({
                variant: currentAnswer?.flagged ? "secondary" : "outline",
                size: "sm",
              })}
              onClick={() => onToggleFlag(current.id)}
              aria-pressed={currentAnswer?.flagged ?? false}
            >
              {currentAnswer?.flagged ? "Ragu ✓" : "Tandai ragu"}
            </button>
          </div>

          {current.passage ? (
            <div className="rounded-xl border border-border bg-muted/40 p-4 text-base leading-relaxed whitespace-pre-wrap">
              {current.passage}
            </div>
          ) : null}

          {current.imageId ? (
            <div className="overflow-hidden rounded-xl border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/media/${current.imageId}`}
                alt="Gambar soal"
                className="max-h-80 w-full object-contain bg-card"
              />
            </div>
          ) : null}

          {current.audioId ? (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-4">
              <Button type="button" variant="outline" onClick={() => void onPlayAudio(current)}>
                Putar audio
              </Button>
              <p className="text-sm text-muted-foreground">
                Putar {currentAnswer?.audioPlays ?? 0}/{initial.maxAudioPlays} (batas server)
              </p>
            </div>
          ) : null}

          <p className="text-base leading-relaxed whitespace-pre-wrap sm:text-lg">{current.prompt}</p>

          <fieldset className="space-y-3">
            <legend className="sr-only">Pilihan jawaban</legend>
            {current.options.map((option, index) => {
              const selected = currentAnswer?.optionId === option.id;
              const label = String.fromCharCode(65 + index);
              return (
                <label
                  key={option.id}
                  className={cn(
                    "flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border p-4 transition",
                    selected ? "border-primary bg-primary/10" : "border-border hover:bg-muted/50",
                  )}
                >
                  <input
                    type="radio"
                    className="mt-1 h-5 w-5 accent-[var(--primary)]"
                    name={`q-${current.id}`}
                    checked={selected}
                    onChange={() => onSelectOption(current, option.id)}
                  />
                  <span className="font-semibold text-primary">{label}.</span>
                  <span className="flex-1 whitespace-pre-wrap">
                    {option.text}
                    {option.imageId ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`/api/media/${option.imageId}`}
                        alt={`Pilihan ${label}`}
                        className="mt-2 max-h-40 rounded-lg border border-border object-contain"
                      />
                    ) : null}
                  </span>
                </label>
              );
            })}
          </fieldset>

          <div className="flex flex-wrap gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={sectionQuestions.findIndex((q) => q.id === current.id) <= 0}
              onClick={() => {
                const idx = sectionQuestions.findIndex((q) => q.id === current.id);
                if (idx > 0) setCurrentId(sectionQuestions[idx - 1]!.id);
              }}
            >
              Sebelumnya
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={sectionQuestions.findIndex((q) => q.id === current.id) >= sectionQuestions.length - 1}
              onClick={() => {
                const idx = sectionQuestions.findIndex((q) => q.id === current.id);
                if (idx < sectionQuestions.length - 1) setCurrentId(sectionQuestions[idx + 1]!.id);
              }}
            >
              Berikutnya
            </Button>
          </div>
        </article>
      </section>
    </div>
  );
}
