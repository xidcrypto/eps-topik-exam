import { describe, expect, it } from "vitest";
import {
  isBotUserAgent,
  normalizeReferrer,
  normalizeTrackPath,
  parseBrowser,
  parseDevice,
} from "@/lib/visitor";
import { createHash } from "node:crypto";

// Mirror server hash formula without importing server-only module.
function hashVisitor(secret: string, dayKey: string, ip: string, ua: string) {
  return createHash("sha256").update(`${secret}|${dayKey}|${ip.trim()}|${ua.slice(0, 300)}`).digest("hex");
}

describe("visitor helpers", () => {
  it("detects bots", () => {
    expect(isBotUserAgent("Googlebot/2.1")).toBe(true);
    expect(isBotUserAgent("curl/8.0")).toBe(true);
    expect(isBotUserAgent("")).toBe(true);
    expect(
      isBotUserAgent(
        "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
      ),
    ).toBe(false);
  });

  it("parses device and browser", () => {
    expect(parseDevice("iPhone")).toBe("mobile");
    expect(parseDevice("iPad")).toBe("tablet");
    expect(parseDevice("Windows NT 10.0")).toBe("desktop");
    expect(parseBrowser("Mozilla/5.0 Chrome/120.0.0.0 Safari/537.36")).toBe("Chrome");
    expect(parseBrowser("Mozilla/5.0 Firefox/121.0")).toBe("Firefox");
  });

  it("normalizes paths and referrers", () => {
    expect(normalizeTrackPath("/dashboard?x=1")).toBe("/dashboard");
    expect(normalizeTrackPath("/api/track")).toBeNull();
    expect(normalizeTrackPath("relative")).toBeNull();
    expect(normalizeReferrer("https://example.com/path", "http://localhost:3000")).toBe("example.com/path");
    expect(normalizeReferrer("http://localhost:3000/login", "http://localhost:3000")).toBeNull();
  });

  it("hashes visitors without embedding raw ip as plain text", () => {
    const hash = hashVisitor("test-secret-value-16", "2026-12-27", "203.0.113.10", "Mozilla/5.0");
    expect(hash).toHaveLength(64);
    expect(hash).not.toContain("203.0.113");
    const hash2 = hashVisitor("test-secret-value-16", "2026-12-28", "203.0.113.10", "Mozilla/5.0");
    expect(hash2).not.toBe(hash);
  });
});
