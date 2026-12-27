import { describe, expect, it } from "vitest";
import { buildExportBody, sanitizeExportCell, toCsv } from "@/lib/export";
import { toPdf } from "@/lib/pdf";
import { addCalendarDays, dateKeyInTimeZone, dayBoundsUtc, parseDateKey } from "@/lib/datetime";

describe("export sanitization", () => {
  it("prefixes formula-like cells", () => {
    expect(sanitizeExportCell("=cmd")).toBe("'=cmd");
    expect(sanitizeExportCell("+1234")).toBe("'+1234");
    expect(sanitizeExportCell("-sum")).toBe("'-sum");
    expect(sanitizeExportCell("@import")).toBe("'@import");
    expect(sanitizeExportCell("normal")).toBe("normal");
  });

  it("builds csv with bom and escaped quotes", () => {
    const csv = toCsv([['say "hi"', "ok"]], ["A", "B"]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"say ""hi"""');
  });

  it("builds a pdf that prefixes formula-like cells", () => {
    const text = Buffer.from(toPdf({ title: "Hasil", headers: ["Name"], rows: [["=cmd"]] })).toString("latin1");
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text).toContain("('=cmd)");
    expect(text).not.toContain("( =cmd)");
  });

  it("builds spreadsheet ml without raw formulas", () => {
    const body = buildExportBody("xlsx", ["Name"], [["=1+1"]], "Recap");
    expect(body).toContain("&apos;=1+1");
    expect(body).toContain('ss:Name="Recap"');
    expect(body).not.toMatch(/>=1\+1</);
  });
});

describe("datetime timezone helpers", () => {
  it("parses and walks date keys", () => {
    expect(parseDateKey("2026-01-02")).toBe("2026-01-02");
    expect(parseDateKey("2026-13-01")).toBeNull();
    expect(addCalendarDays("2026-01-31", 1)).toBe("2026-02-01");
  });

  it("computes jakarta day bounds as utc instants", () => {
    const { start, end } = dayBoundsUtc("2026-06-15", "Asia/Jakarta");
    expect(dateKeyInTimeZone(start, "Asia/Jakarta")).toBe("2026-06-15");
    expect(dateKeyInTimeZone(new Date(end.getTime() - 1), "Asia/Jakarta")).toBe("2026-06-15");
    expect(end.getTime() - start.getTime()).toBeGreaterThan(20 * 3600_000);
  });
});
