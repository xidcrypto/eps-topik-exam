import { describe, expect, it } from "vitest";
import { attemptLockState, shouldAutoSubmitFromViolations } from "@/lib/exam-lock";
import type { PackageConfig } from "@/lib/package-config";

const base: PackageConfig = {
  sectionOrder: ["reading"],
  sectionDurationsMinutes: { reading: 25, listening: 25 },
  pointsPerQuestion: 2.5,
  passingScore: 80,
  lockEnabled: true,
  violationLimit: 3,
};

describe("exam lock helpers", () => {
  it("auto-submits simulation only when limit reached", () => {
    expect(shouldAutoSubmitFromViolations(base, "simulation", 2)).toBe(false);
    expect(shouldAutoSubmitFromViolations(base, "simulation", 3)).toBe(true);
    expect(shouldAutoSubmitFromViolations(base, "practice", 10)).toBe(false);
  });

  it("never auto-submits when limit is 0 or lock off", () => {
    expect(shouldAutoSubmitFromViolations({ ...base, violationLimit: 0 }, "simulation", 5)).toBe(false);
    expect(shouldAutoSubmitFromViolations({ ...base, lockEnabled: false }, "simulation", 5)).toBe(false);
  });

  it("reports lock state for modes", () => {
    expect(attemptLockState(base, "simulation").autoSubmitOnLimit).toBe(true);
    expect(attemptLockState(base, "practice").autoSubmitOnLimit).toBe(false);
  });
});
