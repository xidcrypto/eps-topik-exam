"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  Headphones,
  Loader2,
  Minus,
  Plus,
  Volume2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  completeSectionAction,
  recordAudioPlayAction,
  saveAnswerAction,
  submitAttemptAction,
} from "@/server/actions/exam";
import type { ClientExamAnswer, ClientExamQuestion, StudentAttemptView } from "@/lib/exam-types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type LocalFeedback = {
  isCorrect: boolean;
  explanation: string | null;
  correctOptionId: string | null;
};

type SaveState = "idle" | "saving" | "saved" | "error";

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
 * Interactive CBT exam UI. Parent should remount with a key when server section/status changes.
 */
export function ExamShell({ initial }: { initial: StudentAttemptView }) {
  const isPractice = initial.mode === "practice";
  const [localAnswers, setLocalAnswers] = useState<Record<string, ClientExamAnswer>>({});
  const [localQuestions, setLocalQuestions] = useState<Record<string, ClientExamQuestion>>({});
  const [localFeedback, setLocalFeedback] = useState<Record<string, LocalFeedback>>({});
  const [currentId, setCurrentId] = useState(() => {
    const sectionQuestions = initial.questions.filter((q) =>
      !isPractice && initial.status === "in_progress" && initial.currentSection
        ? q.section === initial.currentSection
        : true,
    );
    return sectionQuestions[0]?.id ?? initial.questions[0]?.id ?? "";
  });
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [fontScale, setFontScale] = useState(1);
  const [imageZoomById, setImageZoomById] = useState<Record<string, number>>({});
  const [imageLightbox, setImageLightbox] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<HTMLSpanElement | null>(null);
  const reloadedRef = useRef(false);
  const pendingQueueRef = useRef<Array<{ questionId: string; optionId?: string | null; flagged?: boolean }>>([]);
  const confirmedAnswersRef = useRef(initial.answers);

  const answers = useMemo(
    () => ({ ...initial.answers, ...localAnswers }),
    [initial.answers, localAnswers],
  );

  const questions = useMemo(
    () => initial.questions.map((q) => localQuestions[q.id] ?? q),
    [initial.questions, localQuestions],
  );

  const sectionQuestions = useMemo(() => {
    if (isPractice || initial.status !== "in_progress" || !initial.currentSection) return questions;
    return questions.filter((q) => q.section === initial.currentSection);
  }, [initial, isPractice, questions]);

  const currentIndex = sectionQuestions.findIndex((q) => q.id === currentId);
  const current = sectionQuestions[currentIndex] ?? sectionQuestions[0];
  const currentAnswer = current ? answers[current.id] : undefined;
  const currentFeedback = current
    ? localFeedback[current.id] ??
      (currentAnswer?.locked
        ? {
            isCorrect: Boolean(current.options.find((o) => o.isCorrect && o.id === currentAnswer.optionId)),
            explanation: current.explanation ?? null,
            correctOptionId: current.options.find((o) => o.isCorrect)?.id ?? null,
          }
        : null)
    : null;

  useEffect(() => {
    const el = timerRef.current;
    if (!el || !initial.sectionDeadline || initial.status !== "in_progress" || isPractice) {
      return;
    }

    const deadlineMs = new Date(initial.sectionDeadline).getTime();
    const serverOffset = new Date(initial.serverNow).getTime() - Date.now();

    const tick = () => {
      const remaining = Math.max(0, deadlineMs - (Date.now() + serverOffset));
      el.textContent = formatMs(remaining);
      el.dataset.urgent = remaining <= 60_000 ? "1" : "0";
      if (remaining === 0 && initial.mode === "simulation" && !reloadedRef.current) {
        reloadedRef.current = true;
        window.location.reload();
      }
    };

    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [initial.sectionDeadline, initial.serverNow, initial.status, initial.mode, isPractice]);

  const persist = useCallback(
    async (patch: { questionId: string; optionId?: string | null; flagged?: boolean }) => {
      setSaveState("saving");
      const result = await saveAnswerAction({
        attemptId: initial.id,
        questionId: patch.questionId,
        optionId: patch.optionId,
        flagged: patch.flagged,
      });
      if (!result.ok) {
        setSaveState("error");
        if (result.rejected) {
          setSaveMessage(result.message ?? "Jawaban ditolak. Perubahan dibatalkan.");
          pendingQueueRef.current = pendingQueueRef.current.filter((item) => item.questionId !== patch.questionId);
          const confirmed = confirmedAnswersRef.current[patch.questionId];
          setLocalAnswers((prev) => {
            if (!confirmed) {
              const next = { ...prev };
              delete next[patch.questionId];
              return next;
            }
            return { ...prev, [patch.questionId]: confirmed };
          });
          return false;
        }
        setSaveMessage(result.message ?? "Gagal menyimpan. Akan dicoba lagi saat online.");
        pendingQueueRef.current = [
          ...pendingQueueRef.current.filter((item) => item.questionId !== patch.questionId),
          patch,
        ];
        return false;
      }
      confirmedAnswersRef.current = {
        ...confirmedAnswersRef.current,
        [patch.questionId]: {
          optionId:
            patch.optionId === undefined
              ? confirmedAnswersRef.current[patch.questionId]?.optionId ?? null
              : patch.optionId,
          flagged:
            patch.flagged === undefined
              ? confirmedAnswersRef.current[patch.questionId]?.flagged ?? false
              : patch.flagged,
          audioPlays: confirmedAnswersRef.current[patch.questionId]?.audioPlays ?? 0,
          locked: result.locked ?? confirmedAnswersRef.current[patch.questionId]?.locked ?? false,
          updatedAt: result.updatedAt ?? new Date().toISOString(),
        },
      };
      pendingQueueRef.current = pendingQueueRef.current.filter((item) => item.questionId !== patch.questionId);
      setSaveState("saved");
      setSaveMessage(result.locked ? "Jawaban dikunci" : "Tersimpan otomatis");
      setLocalAnswers((prev) => {
        const base = prev[patch.questionId] ?? initial.answers[patch.questionId];
        return {
          ...prev,
          [patch.questionId]: {
            optionId: patch.optionId === undefined ? base?.optionId ?? null : patch.optionId,
            flagged: patch.flagged === undefined ? base?.flagged ?? false : patch.flagged,
            audioPlays: base?.audioPlays ?? 0,
            locked: result.locked ?? base?.locked ?? false,
            updatedAt: result.updatedAt ?? new Date().toISOString(),
          },
        };
      });
      if (result.feedback) {
        setLocalFeedback((prev) => ({
          ...prev,
          [patch.questionId]: result.feedback!,
        }));
        setLocalQuestions((prev) => {
          const base = prev[patch.questionId] ?? initial.questions.find((q) => q.id === patch.questionId);
          if (!base) return prev;
          return {
            ...prev,
            [patch.questionId]: {
              ...base,
              explanation: result.feedback!.explanation,
              options: base.options.map((option) => ({
                ...option,
                isCorrect: option.id === result.feedback!.correctOptionId,
              })),
            },
          };
        });
      }
      return true;
    },
    [initial.id, initial.answers, initial.questions],
  );

  useEffect(() => {
    const flushQueue = () => {
      const queue = [...pendingQueueRef.current];
      if (!queue.length) return;
      startTransition(async () => {
        for (const item of queue) {
          await persist(item);
        }
      });
    };
    window.addEventListener("online", flushQueue);
    return () => window.removeEventListener("online", flushQueue);
  }, [persist]);

  const onSelectOption = (question: ClientExamQuestion, optionId: string) => {
    if (answers[question.id]?.locked) return;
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
    if (answers[questionId]?.locked && isPractice) return;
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
      setSaveState("error");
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
        setSaveState("error");
        setSaveMessage("Browser memblokir audio. Ketuk lagi untuk memutar.");
      });
    }
  };

  const selectQuestion = (id: string) => {
    // Client state only — no navigation, so question switches stay instant.
    setCurrentId(id);
    setImageLightbox(false);
    setNavOpen(false);
  };

  const goPrev = () => {
    if (currentIndex > 0) selectQuestion(sectionQuestions[currentIndex - 1]!.id);
  };
  const goNext = () => {
    if (currentIndex < sectionQuestions.length - 1) selectQuestion(sectionQuestions[currentIndex + 1]!.id);
  };

  const answeredInSection = sectionQuestions.filter((q) => answers[q.id]?.optionId).length;
  const flaggedInSection = sectionQuestions.filter((q) => answers[q.id]?.flagged).length;
  const isLastSection =
    !isPractice &&
    initial.currentSection != null &&
    initial.sectionOrder[initial.sectionOrder.length - 1] === initial.currentSection;

  const fontPx = Math.round(18 * fontScale);
  const imageZoom = current ? imageZoomById[current.id] ?? 1 : 1;
  const setImageZoom = (updater: number | ((prev: number) => number)) => {
    if (!current) return;
    setImageZoomById((prev) => {
      const base = prev[current.id] ?? 1;
      const next = typeof updater === "function" ? updater(base) : updater;
      return { ...prev, [current.id]: next };
    });
  };

  if (!current) {
    return (
      <section className="surface-card mx-auto max-w-3xl p-6">
        <p>Tidak ada soal pada bagian ini.</p>
      </section>
    );
  }

  const navigatorGrid = (
    <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-5">
      {sectionQuestions.map((question, index) => {
        const answer = answers[question.id];
        const active = question.id === current.id;
        return (
          <button
            key={question.id}
            type="button"
            className={cn(
              "relative min-h-11 rounded-lg border text-sm font-semibold transition",
              active && "border-primary bg-primary text-primary-foreground shadow-[var(--shadow-xs)]",
              !active && answer?.optionId && "border-success/40 bg-success/10 text-success",
              !active && answer?.flagged && !answer.optionId && "border-warning/50 bg-warning/10 text-warning",
              !active && !answer?.optionId && !answer?.flagged && "border-border bg-card hover:bg-muted",
            )}
            onClick={() => selectQuestion(question.id)}
            aria-current={active ? "true" : undefined}
            aria-label={`Soal ${index + 1}${answer?.optionId ? ", sudah dijawab" : ""}${answer?.flagged ? ", ditandai ragu" : ""}`}
          >
            {index + 1}
            {answer?.flagged ? (
              <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-warning" aria-hidden />
            ) : null}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="flex min-h-[calc(100dvh-4rem)] flex-col bg-background">
      <audio ref={audioRef} preload="none" className="hidden" controls={false} />

      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/95 backdrop-blur-md supports-[backdrop-filter]:bg-card/80">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-3 py-2.5 sm:px-4">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="primary">{isPractice ? "Latihan" : "Simulasi CBT"}</Badge>
              {!isPractice && initial.currentSection ? (
                <Badge>{sectionLabel(initial.currentSection)}</Badge>
              ) : null}
            </div>
            <p className="truncate text-sm font-semibold sm:text-base">{initial.packageTitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Autosave */}
            <div
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-xs font-medium text-muted-foreground"
              role="status"
              aria-live="polite"
            >
              {saveState === "saving" ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                  Menyimpan…
                </>
              ) : saveState === "saved" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-success" aria-hidden />
                  {saveMessage ?? "Tersimpan"}
                </>
              ) : saveState === "error" ? (
                <span className="text-destructive">{saveMessage ?? "Gagal simpan"}</span>
              ) : (
                "Siap"
              )}
            </div>

            {/* Font size */}
            <div className="inline-flex items-center rounded-full border border-border bg-background p-0.5" role="group" aria-label="Ukuran teks">
              <button
                type="button"
                className="touch-target inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted disabled:opacity-40"
                onClick={() => setFontScale((s) => Math.max(0.85, Number((s - 0.1).toFixed(2))))}
                disabled={fontScale <= 0.85}
                aria-label="Perkecil teks"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-xs font-semibold tabular-nums">{Math.round(fontScale * 100)}</span>
              <button
                type="button"
                className="touch-target inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted disabled:opacity-40"
                onClick={() => setFontScale((s) => Math.min(1.4, Number((s + 0.1).toFixed(2))))}
                disabled={fontScale >= 1.4}
                aria-label="Perbesar teks"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Timer */}
            {!isPractice && initial.sectionDeadline && initial.status === "in_progress" ? (
              <div className="rounded-xl border border-border bg-background px-3 py-1.5 text-center">
                <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Sisa waktu</p>
                <span
                  ref={timerRef}
                  className="font-mono text-xl font-bold tabular-nums data-[urgent=1]:text-destructive"
                  aria-live="polite"
                >
                  …
                </span>
              </div>
            ) : (
              <p className="hidden text-xs text-muted-foreground sm:block">
                {isPractice ? "Tanpa batas waktu" : "—"}
              </p>
            )}
          </div>
        </div>
        <div className="border-t border-border/60 bg-muted/30 px-3 py-1.5 text-center text-xs text-muted-foreground sm:px-4">
          Dijawab {answeredInSection}/{sectionQuestions.length}
          {flaggedInSection ? ` · ditandai ragu ${flaggedInSection}` : ""}
          {!isPractice ? " · timer di server" : " · pembahasan setelah menjawab"}
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-3 py-4 sm:px-4 lg:flex-row lg:items-start">
        {/* Question column */}
        <section className="min-w-0 flex-1 space-y-4">
          <article className="surface-card space-y-5 p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm text-muted-foreground">
                  Soal {currentIndex + 1} dari {sectionQuestions.length}
                  {current.categoryName ? ` · ${current.categoryName}` : ""}
                </p>
                <h1 className="mt-1 text-lg font-bold tracking-tight sm:text-xl">Pertanyaan</h1>
              </div>
              <Button
                type="button"
                variant={currentAnswer?.flagged ? "secondary" : "outline"}
                size="sm"
                onClick={() => onToggleFlag(current.id)}
                aria-pressed={currentAnswer?.flagged ?? false}
                disabled={Boolean(currentAnswer?.locked && isPractice)}
              >
                <Flag className={cn("h-4 w-4", currentAnswer?.flagged && "fill-current")} aria-hidden />
                {currentAnswer?.flagged ? "Ragu" : "Tandai ragu"}
              </Button>
            </div>

            {current.passage ? (
              <div
                className="exam-passage rounded-xl border border-border bg-muted/35 p-4 leading-relaxed whitespace-pre-wrap sm:p-5"
                style={{ fontSize: fontPx }}
                lang="ko"
              >
                {current.passage}
              </div>
            ) : null}

            {current.imageId ? (
              <div className="space-y-2">
                <div className="overflow-hidden rounded-xl border border-border bg-card">
                  <button
                    type="button"
                    className="block w-full cursor-zoom-in p-2"
                    onClick={() => setImageLightbox(true)}
                    aria-label="Perbesar gambar soal"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/media/${current.imageId}`}
                      alt="Gambar soal"
                      className="mx-auto max-h-80 object-contain transition-transform"
                      style={{ transform: `scale(${imageZoom})`, transformOrigin: "center center" }}
                    />
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setImageZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                    disabled={imageZoom <= 1}
                    aria-label="Perkecil gambar"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setImageZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                    disabled={imageZoom >= 2.5}
                    aria-label="Perbesar gambar"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                  <span className="text-xs text-muted-foreground">{Math.round(imageZoom * 100)}%</span>
                </div>
              </div>
            ) : null}

            {current.audioId ? (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/20 bg-primary-soft/50 p-4">
                <Button type="button" onClick={() => void onPlayAudio(current)}>
                  <Volume2 className="h-4 w-4" aria-hidden />
                  Putar audio
                </Button>
                <div className="text-sm text-muted-foreground">
                  <p className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <Headphones className="h-4 w-4" aria-hidden />
                    Putar {currentAnswer?.audioPlays ?? 0}/{initial.maxAudioPlays}
                  </p>
                  <p className="text-xs">Batas dihitung di server. Mulai dari ketukan Anda.</p>
                </div>
              </div>
            ) : null}

            <p
              className="exam-prompt font-medium leading-relaxed whitespace-pre-wrap"
              style={{ fontSize: fontPx + 2 }}
              lang="ko"
            >
              {current.prompt}
            </p>

            <fieldset className="space-y-3" disabled={Boolean(currentAnswer?.locked)}>
              <legend className="sr-only">Pilihan jawaban</legend>
              {current.options.map((option, index) => {
                const selected = currentAnswer?.optionId === option.id;
                const label = String.fromCharCode(65 + index);
                const showKey = currentAnswer?.locked && option.isCorrect;
                const showWrong = currentAnswer?.locked && selected && option.isCorrect === false;
                return (
                  <label
                    key={option.id}
                    className={cn(
                      "flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition sm:p-5",
                      selected && !currentAnswer?.locked && "border-primary bg-primary-soft shadow-[var(--shadow-glow)]",
                      showKey && "border-success/60 bg-success/10",
                      showWrong && "border-destructive/50 bg-destructive/10",
                      !selected && !showKey && "border-border hover:border-primary/40 hover:bg-muted/40",
                      currentAnswer?.locked && "cursor-default",
                    )}
                  >
                    <input
                      type="radio"
                      className="sr-only"
                      name={`q-${current.id}`}
                      checked={selected}
                      disabled={Boolean(currentAnswer?.locked)}
                      onChange={() => onSelectOption(current, option.id)}
                    />
                    <span
                      className={cn(
                        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold",
                        selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                      )}
                      aria-hidden
                    >
                      {label}
                    </span>
                    <span
                      className="exam-option-text flex-1 pt-1 leading-relaxed whitespace-pre-wrap"
                      style={{ fontSize: fontPx }}
                      lang="ko"
                    >
                      {option.text}
                      {showKey ? " · kunci" : ""}
                      {showWrong ? " · jawaban Anda" : ""}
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

            {currentFeedback && currentAnswer?.locked ? (
              <div
                className={cn(
                  "rounded-xl border p-4 text-sm",
                  currentFeedback.isCorrect ? "border-success/40 bg-success/10" : "border-warning/40 bg-warning/10",
                )}
                role="status"
              >
                <p className="font-semibold">{currentFeedback.isCorrect ? "Benar" : "Belum tepat"}</p>
                {currentFeedback.explanation ? (
                  <p className="mt-2 whitespace-pre-wrap text-muted-foreground" lang="ko">
                    <span className="font-medium text-foreground">Pembahasan: </span>
                    {currentFeedback.explanation}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
              <Button type="button" variant="outline" disabled={currentIndex <= 0} onClick={goPrev}>
                <ChevronLeft className="h-4 w-4" aria-hidden />
                Sebelumnya
              </Button>
              <Button
                type="button"
                variant="outline"
                className="lg:hidden"
                onClick={() => setNavOpen((o) => !o)}
                aria-expanded={navOpen}
              >
                Navigator
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={currentIndex >= sectionQuestions.length - 1}
                onClick={goNext}
              >
                Berikutnya
                <ChevronRight className="h-4 w-4" aria-hidden />
              </Button>
            </div>
          </article>

          {/* Always-visible exit actions on mobile (aside can be collapsed). */}
          <div className="surface-card space-y-3 p-4 lg:hidden">
            {!isPractice && !isLastSection ? (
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
                const unanswered = sectionQuestions.filter((q) => !answers[q.id]?.optionId).length;
                const msg =
                  unanswered > 0
                    ? `Masih ada ${unanswered} soal belum dijawab. Kirim seluruh sesi sekarang?`
                    : "Kirim seluruh sesi sekarang? Jawaban tidak dapat diubah setelah dikirim.";
                if (!window.confirm(msg)) {
                  event.preventDefault();
                }
              }}
            >
              <input type="hidden" name="attemptId" value={initial.id} />
              <Button type="submit" className="w-full" disabled={pending}>
                {isPractice ? "Selesai & lihat skor" : isLastSection ? "Kirim ujian" : "Kirim seluruh ujian"}
              </Button>
            </form>
          </div>
        </section>

        {/* Side panel */}
        <aside className={cn("w-full space-y-4 lg:sticky lg:top-28 lg:w-72 lg:shrink-0", !navOpen && "hidden lg:block")}>
          <div className="surface-card space-y-3 p-4">
            <p className="text-sm font-semibold">Navigator soal</p>
            {navigatorGrid}
            <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-success/40" /> Dijawab
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-warning/50" /> Ragu
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-primary" /> Aktif
              </span>
            </div>
          </div>

          <div className="surface-card space-y-3 p-4 max-lg:hidden">
            {!isPractice && !isLastSection ? (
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
                const unanswered = sectionQuestions.filter((q) => !answers[q.id]?.optionId).length;
                const msg =
                  unanswered > 0
                    ? `Masih ada ${unanswered} soal belum dijawab. Kirim seluruh sesi sekarang?`
                    : "Kirim seluruh sesi sekarang? Jawaban tidak dapat diubah setelah dikirim.";
                if (!window.confirm(msg)) {
                  event.preventDefault();
                }
              }}
            >
              <input type="hidden" name="attemptId" value={initial.id} />
              <Button type="submit" className="w-full" disabled={pending}>
                {isPractice ? "Selesai & lihat skor" : isLastSection ? "Kirim ujian" : "Kirim seluruh ujian"}
              </Button>
            </form>
          </div>
        </aside>
      </div>

      {/* Image lightbox */}
      {imageLightbox && current.imageId ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[var(--overlay)] p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Gambar soal diperbesar"
        >
          <button type="button" className="absolute inset-0" aria-label="Tutup" onClick={() => setImageLightbox(false)} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/media/${current.imageId}`}
            alt="Gambar soal"
            className="relative z-[1] max-h-[90dvh] max-w-full rounded-xl object-contain shadow-[var(--shadow-lift)]"
          />
        </div>
      ) : null}
    </div>
  );
}
