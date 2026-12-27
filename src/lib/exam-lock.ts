import type { PackageConfig } from "@/lib/package-config";
import { lockEnabled, violationLimit } from "@/lib/package-config";
import type { AttemptViolation } from "@/server/db/schema";

export type { AttemptViolation };

export const DEVICE_TOKEN_COOKIE = "eps_attempt_device";

export const VIOLATION_TYPES = [
  "tab_hidden",
  "leave_fullscreen",
  "nav_block",
  "device_mismatch",
  "admin_force_end",
  "other",
] as const;

export type ViolationType = (typeof VIOLATION_TYPES)[number];

export function attemptLockState(config: PackageConfig, mode: "simulation" | "practice") {
  const enabled = lockEnabled(config);
  const limit = violationLimit(config);
  return {
    enabled,
    /** Practice never auto-submits from violations; simulation does when limit > 0. */
    autoSubmitOnLimit: enabled && mode === "simulation" && limit > 0,
    violationLimit: limit,
  };
}

export function shouldAutoSubmitFromViolations(
  config: PackageConfig,
  mode: "simulation" | "practice",
  violationCount: number,
) {
  const state = attemptLockState(config, mode);
  if (!state.autoSubmitOnLimit) return false;
  return violationCount >= state.violationLimit;
}
