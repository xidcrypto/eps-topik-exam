import { describe, expect, it } from "vitest";
import { previousRange, rangeForPreset } from "@/lib/date-presets";
import { formatDelta, formatDeltaLabel, formatIdNumber, formatRemaining } from "@/lib/format-id";
import { zoneOffsetMinutes } from "@/lib/zone-offset";

describe("admin date presets", () => {
  it("builds inclusive presets from a Jakarta day key", () => {
    expect(rangeForPreset("today", "2026-03-15")).toEqual({ from: "2026-03-15", to: "2026-03-15" });
    expect(rangeForPreset("7d", "2026-03-15")).toEqual({ from: "2026-03-09", to: "2026-03-15" });
    expect(rangeForPreset("month", "2026-03-15")).toEqual({ from: "2026-03-01", to: "2026-03-15" });
    expect(rangeForPreset("last-month", "2026-03-15")).toEqual({ from: "2026-02-01", to: "2026-02-28" });
  });

  it("walks back an equal previous period", () => {
    expect(previousRange("2026-03-09", "2026-03-15")).toEqual({
      startKey: "2026-03-02",
      endKey: "2026-03-08",
    });
  });
});

describe("indonesian admin formats", () => {
  it("formats numbers without currency and labels deltas", () => {
    expect(formatIdNumber(1250.5, 1)).toBe("1.250,5");
    expect(formatDelta(12, 10)).toBe(20);
    expect(formatDelta(1, 0)).toBeNull();
    expect(formatDeltaLabel(null)).toBe("Tidak ada pembanding");
    expect(formatRemaining(90_000)).toBe("2 mnt");
    expect(formatRemaining(0)).toBe("Waktu habis");
    expect(formatRemaining(null)).toBe("Tanpa batas");
  });

  it("uses a +7 hour offset for Jakarta", () => {
    expect(zoneOffsetMinutes("Asia/Jakarta", new Date("2026-06-15T12:00:00Z"))).toBe(420);
  });
});
