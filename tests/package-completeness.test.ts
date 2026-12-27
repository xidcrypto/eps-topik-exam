import { describe, expect, it } from "vitest";
import { packageCompleteness, type CompletenessQuestion } from "@/lib/package-completeness";

function question(partial: Partial<CompletenessQuestion> & Pick<CompletenessQuestion, "id" | "section">): CompletenessQuestion {
  return {
    status: "published",
    hasAudio: partial.section === "listening",
    ...partial,
  };
}

function pack(reading: number, listening: number) {
  const questions = [
    ...Array.from({ length: reading }, (_, index) => question({ id: `r${index}`, section: "reading", hasAudio: false })),
    ...Array.from({ length: listening }, (_, index) => question({ id: `l${index}`, section: "listening" })),
  ];
  return packageCompleteness({
    questions,
    sectionOrder: ["reading", "listening"],
    expected: { reading: 2, listening: 2 },
  });
}

describe("package completeness", () => {
  it("is publishable when each section has the expected published questions", () => {
    const result = pack(2, 2);
    expect(result.publishable).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it("blocks publish when a section is short, a question is draft, or audio is missing", () => {
    const result = packageCompleteness({
      questions: [
        question({ id: "r1", section: "reading", hasAudio: false }),
        question({ id: "l1", section: "listening", status: "draft", hasAudio: false }),
      ],
      sectionOrder: ["reading", "listening"],
      expected: { reading: 2, listening: 1 },
    });
    expect(result.publishable).toBe(false);
    expect(result.issues.map((issue) => issue.level)).toEqual(["publish", "publish", "warn"]);
    expect(result.issues[0]?.text).toContain("membaca perlu 2");
  });

  it("refuses duplicates and trashed questions even as a draft", () => {
    const result = packageCompleteness({
      questions: [
        question({ id: "same", section: "reading", hasAudio: false }),
        question({ id: "same", section: "reading", hasAudio: false, trashed: true }),
      ],
      sectionOrder: ["reading"],
      expected: { reading: 1, listening: 20 },
    });
    expect(result.issues.filter((issue) => issue.level === "block")).toHaveLength(2);
    expect(result.counts.listening).toBe(0);
  });
});
