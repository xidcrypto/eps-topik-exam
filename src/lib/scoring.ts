import type { PackageConfig } from "@/lib/package-config";

/** Max lag (ms) allowed past a section deadline when accepting an answer write. */
export const ANSWER_DEADLINE_TOLERANCE_MS = 5_000;

/** Max listening plays recorded per question on the server. */
export const MAX_AUDIO_PLAYS_PER_QUESTION = 3;

export type ScoreableOption = {
  id: string;
  isCorrect: boolean;
};

export type ScoreableQuestion = {
  id: string;
  section: "reading" | "listening";
  options: ScoreableOption[];
};

export type AttemptScoreResult = {
  total: number;
  bySection: Partial<Record<"reading" | "listening", number>>;
  maxTotal: number;
  maxBySection: Partial<Record<"reading" | "listening", number>>;
  correctCount: number;
  answeredCount: number;
  totalQuestions: number;
  passed: boolean;
  pointsPerQuestion: number;
  passingScore: number;
};

/** Alias used in attempt rows and client result views. */
export type AttemptScores = AttemptScoreResult;

/**
 * Score an attempt from the frozen snapshot and chosen option ids.
 * Keys never leave the server in live payloads; this is called only on submit.
 */
export function scoreAttempt(
  snapshot: ScoreableQuestion[],
  answers: ReadonlyMap<string, string | null | undefined>,
  config: Pick<PackageConfig, "pointsPerQuestion" | "passingScore">,
): AttemptScoreResult {
  const points = config.pointsPerQuestion;
  const bySection: Partial<Record<"reading" | "listening", number>> = {};
  const maxBySection: Partial<Record<"reading" | "listening", number>> = {};
  let correctCount = 0;
  let answeredCount = 0;

  for (const question of snapshot) {
    maxBySection[question.section] = (maxBySection[question.section] ?? 0) + points;
    const optionId = answers.get(question.id);
    if (optionId) {
      answeredCount += 1;
      const chosen = question.options.find((option) => option.id === optionId);
      if (chosen?.isCorrect) {
        correctCount += 1;
        bySection[question.section] = (bySection[question.section] ?? 0) + points;
      }
    }
  }

  const total = Object.values(bySection).reduce((sum, value) => sum + (value ?? 0), 0);
  const maxTotal = snapshot.length * points;

  return {
    total,
    bySection,
    maxTotal,
    maxBySection,
    correctCount,
    answeredCount,
    totalQuestions: snapshot.length,
    passed: total >= config.passingScore,
    pointsPerQuestion: points,
    passingScore: config.passingScore,
  };
}

/** True when `now` is still within the deadline plus the allowed write tolerance. */
export function isWithinAnswerWindow(deadline: Date | string | null | undefined, now: Date, toleranceMs = ANSWER_DEADLINE_TOLERANCE_MS) {
  if (!deadline) return true;
  const end = typeof deadline === "string" ? new Date(deadline) : deadline;
  if (Number.isNaN(end.getTime())) return false;
  return now.getTime() <= end.getTime() + toleranceMs;
}

/** True when the display/advance deadline has passed (no write tolerance). */
export function isSectionExpired(deadline: Date | string | null | undefined, now: Date) {
  if (!deadline) return false;
  const end = typeof deadline === "string" ? new Date(deadline) : deadline;
  if (Number.isNaN(end.getTime())) return true;
  return now.getTime() > end.getTime();
}

export function remainingMs(deadline: Date | string | null | undefined, now: Date) {
  if (!deadline) return null;
  const end = typeof deadline === "string" ? new Date(deadline) : deadline;
  if (Number.isNaN(end.getTime())) return 0;
  return Math.max(0, end.getTime() - now.getTime());
}

export function addMinutes(start: Date, minutes: number) {
  return new Date(start.getTime() + minutes * 60_000);
}

/** Strip answer keys and explanations for client delivery during an active attempt. */
export function toClientQuestions<T extends {
  id: string;
  position: number;
  section: "reading" | "listening";
  categoryId: string;
  categoryName: string;
  prompt: string;
  passage: string | null;
  imageId: string | null;
  audioId: string | null;
  explanation: string | null;
  options: Array<{ id: string; position: number; text: string | null; imageId: string | null; isCorrect: boolean }>;
}>(snapshot: T[]) {
  return snapshot.map((question) => ({
    id: question.id,
    position: question.position,
    section: question.section,
    categoryId: question.categoryId,
    categoryName: question.categoryName,
    prompt: question.prompt,
    passage: question.passage,
    imageId: question.imageId,
    audioId: question.audioId,
    options: question.options
      .map((option) => ({
        id: option.id,
        position: option.position,
        text: option.text,
        imageId: option.imageId,
      }))
      .sort((a, b) => a.position - b.position),
  }));
}

/** After submit (or locked practice item), attach correctness + explanation safely. */
export function toRevealedQuestions<T extends {
  id: string;
  position: number;
  section: "reading" | "listening";
  categoryId: string;
  categoryName: string;
  prompt: string;
  passage: string | null;
  imageId: string | null;
  audioId: string | null;
  explanation: string | null;
  options: Array<{ id: string; position: number; text: string | null; imageId: string | null; isCorrect: boolean }>;
}>(snapshot: T[], revealQuestionIds?: ReadonlySet<string>) {
  return snapshot.map((question) => {
    const reveal = !revealQuestionIds || revealQuestionIds.has(question.id);
    return {
      id: question.id,
      position: question.position,
      section: question.section,
      categoryId: question.categoryId,
      categoryName: question.categoryName,
      prompt: question.prompt,
      passage: question.passage,
      imageId: question.imageId,
      audioId: question.audioId,
      explanation: reveal ? question.explanation : null,
      options: question.options
        .map((option) => ({
          id: option.id,
          position: option.position,
          text: option.text,
          imageId: option.imageId,
          isCorrect: reveal ? option.isCorrect : undefined,
        }))
        .sort((a, b) => a.position - b.position),
    };
  });
}
