import type { PackageConfig } from "@/lib/package-config";
import type { AttemptScores, CategoryStat } from "@/lib/scoring";

export type ClientExamOption = {
  id: string;
  position: number;
  text: string | null;
  imageId: string | null;
  isCorrect?: boolean;
};

export type ClientExamQuestion = {
  id: string;
  position: number;
  section: "reading" | "listening";
  categoryId: string;
  categoryName: string;
  prompt: string;
  passage: string | null;
  imageId: string | null;
  audioId: string | null;
  explanation?: string | null;
  options: ClientExamOption[];
};

export type ClientExamAnswer = {
  optionId: string | null;
  flagged: boolean;
  audioPlays: number;
  locked: boolean;
  updatedAt: string;
};

export type StudentAttemptView = {
  id: string;
  packageId: string | null;
  packageTitle: string;
  sourceCategoryId: string | null;
  mode: "simulation" | "practice";
  status: "in_progress" | "submitted" | "expired";
  config: PackageConfig;
  currentSection: "reading" | "listening" | null;
  sectionDeadline: string | null;
  sectionOrder: Array<"reading" | "listening">;
  serverNow: string;
  remainingMs: number | null;
  questions: ClientExamQuestion[];
  answers: Record<string, ClientExamAnswer>;
  scores: AttemptScores | null;
  categoryStats: CategoryStat[] | null;
  startedAt: string;
  submittedAt: string | null;
  maxAudioPlays: number;
  /** Exam lock chrome / navigation lockdown. */
  lockEnabled: boolean;
  /** Rules confirmed + device bound (or lock off). */
  lockConfirmed: boolean;
  violationCount: number;
  violationLimit: number;
  /** Simulation section timer has started (false while on rules screen). */
  timerStarted: boolean;
};

export type AttemptHistoryItem = {
  id: string;
  packageId: string | null;
  packageTitle: string;
  mode: "simulation" | "practice";
  status: "in_progress" | "submitted" | "expired";
  scores: AttemptScores | null;
  startedAt: string;
  submittedAt: string | null;
};
