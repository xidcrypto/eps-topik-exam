import { describe, expect, it } from "vitest";
import {
  SETTINGS_DEFAULTS,
  appSettingsSchema,
  parseSettingsGroup,
  safeParseSettingsGroup,
} from "@/lib/settings/schema";
import { packageConfigFromExamSettings } from "@/lib/package-config";

describe("settings schema", () => {
  it("provides safe defaults for every group", () => {
    const parsed = appSettingsSchema.parse(SETTINGS_DEFAULTS);
    expect(parsed.general.siteName).toBeTruthy();
    expect(parsed.accounts.registrationOpen).toBe(false);
    expect(parsed.exam.maxAudioPlays).toBe(3);
    expect(parsed.exam.lockSimulation).toBe(true);
    expect(parsed.exam.lockPractice).toBe(true);
    expect(parsed.exam.violationLimit).toBe(3);
    expect(parsed.maintenance.enabled).toBe(false);
    expect(parsed.visitors.retentionDays).toBe(90);
    expect(parsed.appearance.defaultTheme).toBe("light");
  });

  it("rejects script tags and invalid colors", () => {
    expect(safeParseSettingsGroup("general", { siteName: "ok", footerText: "<script>x</script>" }).success).toBe(
      false,
    );
    expect(safeParseSettingsGroup("appearance", { primaryColor: "red" }).success).toBe(false);
    expect(safeParseSettingsGroup("appearance", { primaryColor: "#0f766e" }).success).toBe(true);
  });

  it("parses exam group and maps to package config defaults", () => {
    const exam = parseSettingsGroup("exam", {
      defaultReadingMinutes: 30,
      maxAudioPlays: 5,
      passingScoreDefault: 70,
    });
    const config = packageConfigFromExamSettings(exam, "simulation");
    expect(config.sectionDurationsMinutes.reading).toBe(30);
    expect(config.maxAudioPlays).toBe(5);
    expect(config.passingScore).toBe(70);
    expect(config.lockEnabled).toBe(true);
    expect(config.violationLimit).toBe(3);

    const practice = packageConfigFromExamSettings(
      parseSettingsGroup("exam", { lockPractice: false, violationLimit: 0 }),
      "practice",
    );
    expect(practice.lockEnabled).toBe(false);
    expect(practice.violationLimit).toBe(0);
  });

  it("keeps SETTINGS_DEFAULTS stable for clients", () => {
    expect(SETTINGS_DEFAULTS.seo.indexingEnabled).toBe(true);
    expect(SETTINGS_DEFAULTS.accounts.sessionLifetimeDays).toBe(7);
    expect(SETTINGS_DEFAULTS.appearance.defaultTheme).toBe("light");
    expect(parseSettingsGroup("appearance", { defaultTheme: "system" }).defaultTheme).toBe("light");
    expect(parseSettingsGroup("appearance", { defaultTheme: "dark" }).defaultTheme).toBe("dark");
  });
});
