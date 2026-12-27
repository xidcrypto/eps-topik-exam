import { describe, expect, it } from "vitest";
import { questionSnapshotsEqual, type QuestionSnapshot } from "@/lib/question-snapshot";

function sample(patch: Partial<QuestionSnapshot> = {}): QuestionSnapshot {
  return {
    categoryId: "cat",
    prompt: "질문",
    passage: null,
    explanation: null,
    imageId: null,
    audioId: null,
    status: "draft",
    options: [
      { position: 1, text: "가", imageId: null, isCorrect: true },
      { position: 2, text: "나", imageId: null, isCorrect: false },
    ],
    ...patch,
  };
}

describe("question snapshots", () => {
  it("treats the same content as equal even if option order differs", () => {
    const left = sample();
    const right = sample({
      options: [...left.options].reverse(),
    });
    expect(questionSnapshotsEqual(left, right)).toBe(true);
  });

  it("treats a status or answer-key change as a new version", () => {
    expect(questionSnapshotsEqual(sample(), sample({ status: "published" }))).toBe(false);
    const changed = sample();
    changed.options = changed.options.map((option) => ({ ...option, isCorrect: option.position === 2 }));
    expect(questionSnapshotsEqual(sample(), changed)).toBe(false);
  });
});
