import { describe, expect, it } from "vitest";
import { contrastingForeground, hexLuminance } from "@/lib/color";

describe("color contrast helpers", () => {
  it("picks dark foreground on light primaries", () => {
    expect(contrastingForeground("#5eead4")).toBe("#042f2e");
    expect(hexLuminance("#5eead4")).toBeGreaterThan(0.45);
  });

  it("picks white foreground on dark primaries", () => {
    expect(contrastingForeground("#0f766e")).toBe("#ffffff");
    expect(hexLuminance("#0f766e")).toBeLessThan(0.45);
  });
});
