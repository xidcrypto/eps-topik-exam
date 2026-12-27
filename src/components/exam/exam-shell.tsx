"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  Headphones,
  Loader2,
  Menu,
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
import { Button } from "@/components/ui/button";
import { useFormConfirm } from "@/components/ui/form-confirm";
import { Lightbox } from "@/components/ui/lightbox";
import { Sheet } from "@/components/ui/sheet";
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const submitConfirm = useFormConfirm(true);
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
      el.dataset.urgency = remaining <= 60_000 ? "danger" : remaining <= 5 * 60_000 ? "warn" : "ok";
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
      <section className="mx-auto max-w-3xl p-6">
        <p>Tidak ada soal pada bagian ini.</p>
      </section>
    );
  }

  const marks = ["①", "②", "③", "④"];
  const isLastQuestion = currentIndex >= sectionQuestions.length - 1;
  const progress = sectionQuestions.length ? answeredInSection / sectionQuestions.length : 0;
  const plays = currentAnswer?.audioPlays ?? 0;
  const playsLeft = Math.max(0, initial.maxAudioPlays - plays);

  const guardSubmit = (event: FormEvent<HTMLFormElement>) => {
    const unanswered = sectionQuestions.filter((q) => !answers[q.id]?.optionId).length;
    const msg =
      unanswered > 0
        ? `Masih ada ${unanswered} soal belum dijawab. Kumpulkan sesi sekarang?`
        : "Kumpulkan sesi sekarang? Jawaban tidak dapat diubah setelah dikirim.";
    submitConfirm.guard(event, msg);
  };

  const openIds = new Set(sectionQuestions.map((question) => question.id));
  const laterQuestions = questions.filter((question) => !openIds.has(question.id));
  const laterLabel = laterQuestions.length
    ? `${laterQuestions[0]!.position}–${laterQuestions[laterQuestions.length - 1]!.position}`
    : null;
  const navigatorSections = [...new Set(questions.map((question) => question.section))];

  const navigatorGrid = (
    <div className="space-y-4">
      {navigatorSections.map((section) => {
        const group = questions.filter((question) => question.section === section);
        const locked = group.every((question) => !openIds.has(question.id));
        return (
          <div key={section}>
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              {sectionLabel(section)} · {group[0]?.position}–{group[group.length - 1]?.position}
              {locked ? " · belum dibuka" : ""}
            </p>
            <div className="grid grid-cols-5 gap-2">
              {group.map((question) => {
                const answer = answers[question.id];
                const active = question.id === current.id;
                const answered = Boolean(answer?.optionId);
                const unsure = Boolean(answer?.flagged);
                const open = openIds.has(question.id);
                return (
                  <button
                    key={question.id}
                    type="button"
                    disabled={!open}
                    className={cn(
                      "relative min-h-11 rounded-xl border text-sm font-semibold",
                      active && "border-primary bg-primary text-primary-foreground",
                      open && !active && answered && "border-primary/40 bg-primary-soft text-primary",
                      open && !active && !answered && unsure && "border-warning bg-warning/10 text-warning",
                      open && !active && !answered && !unsure && "border-border bg-card text-muted-foreground",
                      !open && "cursor-not-allowed border-dashed border-border bg-muted/40 text-muted-foreground",
                    )}
                    onClick={() => open && selectQuestion(question.id)}
                    aria-current={active ? "true" : undefined}
                    aria-label={
                      open
                        ? `Soal ${question.position}${answered ? ", sudah dijawab" : ", kosong"}${unsure ? ", ragu" : ""}`
                        : `Soal ${question.position}, belum dibuka`
                    }
                  >
                    {question.position}
                    {unsure && open ? <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-warning" aria-hidden /> : null}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-background">
      <audio ref={audioRef} preload="none" className="hidden" />

      <header className="shrink-0 border-b border-border bg-card" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div className="flex h-12 max-h-16 items-center gap-2 px-3">
          <p className="shrink-0 text-sm font-bold tabular-nums" aria-live="polite">
            {current ? current.position : 0}/{questions.length}
          </p>
          <p className="flex min-w-0 flex-1 items-center gap-1 text-xs font-medium text-muted-foreground" role="status" aria-live="polite">
            {saveState === "saving" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden />
                <span className="truncate">Menyimpan</span>
              </>
            ) : saveState === "saved" ? (
              <>
                <Check className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden />
                <span className="truncate">Tersimpan</span>
              </>
            ) : saveState === "error" ? (
              <span className="truncate text-destructive">{saveMessage ?? "Gagal simpan"}</span>
            ) : null}
          </p>
          {!isPractice && initial.sectionDeadline && initial.status === "in_progress" ? (
            <span
              ref={timerRef}
              className="shrink-0 font-mono text-base font-bold tabular-nums data-[urgency=warn]:text-warning data-[urgency=danger]:text-destructive"
              aria-live="polite"
              aria-label="Sisa waktu"
            >
              …
            </span>
          ) : null}
          <button
            type="button"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border"
            aria-label="Menu ujian"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <div className="h-1 overflow-hidden bg-muted" aria-hidden>
          <div className="h-full w-full origin-left bg-primary" style={{ transform: `scaleX(${progress})` }} />
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 text-xs font-medium text-muted-foreground">
              <span className="block truncate">
                {!isPractice && initial.currentSection ? sectionLabel(initial.currentSection) : "Latihan"}
                {current.categoryName ? ` · ${current.categoryName}` : ""}
              </span>
              {laterLabel ? (
                <span className="mt-0.5 block text-[11px] leading-snug">
                  Soal {laterLabel} ada. Dibuka setelah bagian ini, lewat tombol Lanjut bagian.
                </span>
              ) : null}
            </p>
            <button
              type="button"
              className={cn(
                "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border",
                currentAnswer?.flagged ? "border-warning bg-warning/10 text-warning" : "border-border text-muted-foreground",
              )}
              aria-label={currentAnswer?.flagged ? "Hapus tanda ragu" : "Tandai ragu"}
              aria-pressed={currentAnswer?.flagged ?? false}
              disabled={Boolean(currentAnswer?.locked && isPractice)}
              onClick={() => onToggleFlag(current.id)}
            >
              <Flag className={cn("h-4 w-4", currentAnswer?.flagged && "fill-current")} aria-hidden />
            </button>
          </div>

          {current.passage ? (
            <div
              className="exam-passage rounded-xl bg-primary-soft px-3 py-2 leading-snug whitespace-pre-wrap"
              style={{ fontSize: Math.max(15, fontPx - 1) }}
              lang="ko"
            >
              {current.passage}
            </div>
          ) : null}

          {current.imageId ? (
            <button type="button" className="overflow-hidden rounded-xl border border-border bg-card p-2" onClick={() => setImageLightbox(true)} aria-label="Perbesar gambar soal">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/media/${current.imageId}`}
                alt="Gambar soal"
                className="mx-auto h-36 w-full object-contain"
                style={{ transform: `scale(${imageZoom})`, transformOrigin: "center center" }}
              />
            </button>
          ) : null}

          {current.audioId ? (
            <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary-soft px-3 py-2">
              <Button type="button" size="sm" className="shrink-0" onClick={() => void onPlayAudio(current)} disabled={playsLeft <= 0}>
                <Volume2 className="h-4 w-4" aria-hidden />
                Putar
              </Button>
              <div className="min-w-0 text-sm">
                <p className="inline-flex items-center gap-1.5 font-semibold">
                  <Headphones className="h-4 w-4 shrink-0" aria-hidden />
                  Audio mendengar
                </p>
                <p className="text-xs text-muted-foreground">Sisa putar {playsLeft} dari {initial.maxAudioPlays}</p>
              </div>
            </div>
          ) : null}

          <p className="exam-prompt font-medium leading-snug whitespace-pre-wrap" style={{ fontSize: fontPx }} lang="ko">
            {current.prompt}
          </p>

          <fieldset className="space-y-2" disabled={Boolean(currentAnswer?.locked)}>
            <legend className="sr-only">Pilihan jawaban</legend>
            {current.options.map((option, index) => {
              const selected = currentAnswer?.optionId === option.id;
              const mark = marks[index] ?? String(index + 1);
              const showKey = currentAnswer?.locked && option.isCorrect;
              const showWrong = currentAnswer?.locked && selected && option.isCorrect === false;
              return (
                <label
                  key={option.id}
                  className={cn(
                    "flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 bg-card px-3",
                    selected && !currentAnswer?.locked && "border-primary bg-primary-soft",
                    showKey && "border-success bg-success/10",
                    showWrong && "border-destructive bg-destructive/10",
                    !selected && !showKey && "border-border",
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
                      "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                      selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                    )}
                    aria-hidden
                  >
                    {mark}
                  </span>
                  <span className="exam-option-text min-w-0 flex-1 leading-snug whitespace-pre-wrap" lang="ko">
                    {option.text}
                    {showKey ? " · kunci" : ""}
                    {showWrong ? " · jawaban Anda" : ""}
                    {option.imageId ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/api/media/${option.imageId}`} alt={`Pilihan ${mark}`} className="mt-2 max-h-28 rounded-lg border border-border object-contain" />
                    ) : null}
                  </span>
                </label>
              );
            })}
          </fieldset>

          {currentFeedback && currentAnswer?.locked ? (
            <div
              className={cn(
                "rounded-xl border px-3 py-2 text-sm",
                currentFeedback.isCorrect ? "border-success/40 bg-success/10" : "border-warning/40 bg-warning/10",
              )}
              role="status"
            >
              <p className="font-semibold">{currentFeedback.isCorrect ? "Benar" : "Belum tepat"}</p>
              {currentFeedback.explanation ? (
                <p className="mt-1 whitespace-pre-wrap leading-snug text-muted-foreground" lang="ko">
                  {currentFeedback.explanation}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <nav
        className="shrink-0 border-t border-border bg-card px-3 pt-2"
        style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
        aria-label="Navigasi soal"
      >
        <div className="mx-auto flex w-full max-w-2xl items-center gap-2">
          <Button type="button" variant="outline" className="min-h-11 min-w-0 flex-1 px-2 text-xs sm:text-sm" disabled={currentIndex <= 0} onClick={goPrev}>
            <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden />
            Sebelumnya
          </Button>
          <Button type="button" variant="outline" className="min-h-11 min-w-0 flex-1 px-2 text-xs sm:text-sm" onClick={() => setNavOpen(true)}>
            Daftar soal
          </Button>
          {isLastQuestion ? (
            !isPractice && !isLastSection ? (
              <form action={completeSectionAction} className="min-w-0 flex-1">
                <input type="hidden" name="attemptId" value={initial.id} />
                <Button type="submit" className="min-h-11 w-full px-2 text-xs sm:text-sm" disabled={pending}>
                  Lanjut bagian
                </Button>
              </form>
            ) : (
              <form action={submitAttemptAction} onSubmit={guardSubmit} className="min-w-0 flex-1">
                <input type="hidden" name="attemptId" value={initial.id} />
                <Button type="submit" className="min-h-11 w-full px-2 text-xs sm:text-sm" disabled={pending}>
                  Kumpulkan
                </Button>
              </form>
            )
          ) : (
            <Button type="button" className="min-h-11 min-w-0 flex-1 px-2 text-xs sm:text-sm" onClick={goNext}>
              Berikutnya
              <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
            </Button>
          )}
        </div>
      </nav>

      <Sheet open={navOpen} onOpenChange={setNavOpen} title="Daftar soal">
        <p className="mb-3 text-xs text-muted-foreground">
          {answeredInSection} dijawab
          {flaggedInSection ? ` · ${flaggedInSection} ragu` : ""} · {sectionQuestions.length - answeredInSection} kosong
          {laterLabel ? `. Nomor ${laterLabel} belum dibuka.` : ""}
        </p>
        {navigatorGrid}
        <ul className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
          <li className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-primary-soft" /> Dijawab</li>
          <li className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-warning/40" /> Ragu</li>
          <li className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm border border-border" /> Kosong</li>
        </ul>
      </Sheet>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen} title="Menu ujian">
        <div className="space-y-4">
          <div>
            <p className="text-sm font-semibold">Ukuran teks</p>
            <div className="mt-2 flex items-center gap-2" role="group" aria-label="Ukuran teks">
              <Button type="button" variant="outline" className="min-h-11 flex-1" onClick={() => setFontScale((s) => Math.max(0.85, Number((s - 0.1).toFixed(2))))} disabled={fontScale <= 0.85} aria-label="Perkecil teks">
                A−
              </Button>
              <Button type="button" variant="outline" className="min-h-11 flex-1" onClick={() => setFontScale((s) => Math.min(1.4, Number((s + 0.1).toFixed(2))))} disabled={fontScale >= 1.4} aria-label="Perbesar teks">
                A+
              </Button>
            </div>
          </div>
          {current.imageId ? (
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="icon" aria-label="Perkecil gambar" disabled={imageZoom <= 1} onClick={() => setImageZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}>
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Button type="button" variant="outline" size="icon" aria-label="Perbesar gambar" disabled={imageZoom >= 2.5} onClick={() => setImageZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}>
                <ZoomIn className="h-4 w-4" />
              </Button>
            </div>
          ) : null}
          <form action={submitAttemptAction} onSubmit={guardSubmit}>
            <input type="hidden" name="attemptId" value={initial.id} />
            <Button type="submit" className="min-h-11 w-full" disabled={pending}>
              Kumpulkan
            </Button>
          </form>
          <p className="text-xs text-muted-foreground">
            {isPractice ? "Pembahasan muncul setelah jawaban dikunci." : "Keluar hanya lewat Kumpulkan."}
          </p>
        </div>
      </Sheet>
      {submitConfirm.dialog}
      <Lightbox
        open={imageLightbox && Boolean(current.imageId)}
        onOpenChange={setImageLightbox}
        src={current.imageId ? `/api/media/${current.imageId}` : ""}
        alt="Gambar soal"
      />
    </div>
  );
}

