import type { AttemptScores } from "@/lib/scoring";
import type { PracticeDocumentData } from "@/components/results/practice-document";

export function sectionRows(scores: AttemptScores | null) {
  if (!scores) return [];
  return (["reading", "listening"] as const).flatMap((section) => {
    const max = scores.maxBySection[section];
    if (max == null) return [];
    return [{
      name: section === "reading" ? "Membaca" : "Mendengar",
      got: scores.bySection[section] ?? 0,
      max,
    }];
  });
}

export function attemptStatusLabel(status: string) {
  if (status === "submitted") return "Selesai";
  if (status === "expired") return "Waktu habis";
  if (status === "in_progress") return "Masih berlangsung";
  return status;
}

export function attemptModeLabel(mode: string) {
  return mode === "practice" ? "Latihan" : "Simulasi";
}

export function documentShell(input: {
  kind: PracticeDocumentData["kind"];
  siteName: string;
  learnerName: string;
  packageTitle: string;
  mode: string;
  status: string;
  startedLabel: string;
  submittedLabel: string | null;
  scores: AttemptScores | null;
  backHref: string;
  extra?: PracticeDocumentData["extra"];
}): PracticeDocumentData {
  return {
    kind: input.kind,
    siteName: input.siteName,
    learnerName: input.learnerName,
    packageTitle: input.packageTitle,
    modeLabel: attemptModeLabel(input.mode),
    statusLabel: attemptStatusLabel(input.status),
    startedLabel: input.startedLabel,
    submittedLabel: input.submittedLabel ?? "Belum selesai",
    scores: input.scores,
    sections: sectionRows(input.scores),
    backHref: input.backHref,
    extra: input.extra,
  };
}
