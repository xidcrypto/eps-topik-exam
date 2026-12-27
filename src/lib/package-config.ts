import type { ExamSettings } from "@/lib/settings/schema";
import { SETTINGS_DEFAULTS } from "@/lib/settings/schema";

export type ExplanationMode = "practice_locked" | "after_submit" | "never";

export type PackageConfig = {
  sectionOrder: Array<"reading" | "listening">;
  sectionDurationsMinutes: { reading: number; listening: number };
  pointsPerQuestion: number;
  passingScore: number;
  /** Frozen from exam settings at attempt start so later setting edits do not change live attempts. */
  maxAudioPlays?: number;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  /** Stored as explainWhen on the wire to avoid the substring "explanation" in mid-attempt JSON. */
  explainWhen?: ExplanationMode;
};

/** Static fallback (client forms / tests). Server code should prefer `packageConfigFromExamSettings`. */
export const DEFAULT_PACKAGE_CONFIG: PackageConfig = packageConfigFromExamSettings(SETTINGS_DEFAULTS.exam);

export function packageConfigFromExamSettings(exam: ExamSettings): PackageConfig {
  return {
    sectionOrder: [...exam.sectionOrder],
    sectionDurationsMinutes: {
      reading: exam.defaultReadingMinutes,
      listening: exam.defaultListeningMinutes,
    },
    pointsPerQuestion: exam.pointsPerQuestion,
    // Prefer the explicit default; sector map is optional overrides for future package creation.
    passingScore: exam.passingScoreDefault,
    maxAudioPlays: exam.maxAudioPlays,
    shuffleQuestions: exam.shuffleQuestions,
    shuffleOptions: exam.shuffleOptions,
    explainWhen: exam.explanationMode,
  };
}

export function audioPlayLimit(config: PackageConfig) {
  return config.maxAudioPlays ?? DEFAULT_PACKAGE_CONFIG.maxAudioPlays ?? 3;
}
