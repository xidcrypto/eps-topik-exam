import { describe, expect, it } from "vitest";
import { viewTransitionGuardScript } from "@/lib/view-transition-guard";

describe("view transition guard", () => {
  const script = viewTransitionGuardScript();

  it("skips admin and exam routes and reduced motion", () => {
    expect(script).toContain('path==="/admin"');
    expect(script).toContain('path.indexOf("/exam/")===0');
    expect(script).toContain("prefers-reduced-motion: reduce");
  });

  it("skips a snapshot that is still up after 180ms", () => {
    expect(script).toContain("skipTransition");
    expect(script).toContain("},180)");
    expect(script).not.toContain("duration: 0s");
  });

  it("keeps the update promise so a skipped transition still commits", () => {
    expect(script).toContain("updateCallbackDone:settled");
    expect(script).toContain("Promise.resolve(value)");
  });
});
