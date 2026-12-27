import { describe, expect, it } from "vitest";
import { arrangeAttemptSnapshot } from "@/lib/shuffle-snapshot";

function question(position: number, section: "reading" | "listening", correct = 1) {
  return {
    id: `${section}-${position}`,
    position,
    section,
    options: [1, 2, 3, 4].map((slot) => ({
      id: `${section}-${position}-o${slot}`,
      position: slot,
      isCorrect: slot === correct,
    })),
  };
}

describe("arrangeAttemptSnapshot", () => {
  const snapshot = [
    question(21, "listening", 2),
    question(1, "reading", 1),
    question(22, "listening", 4),
    question(2, "reading", 3),
  ];

  it("keeps reading in 1–N and listening after it, even if the package order was reversed", () => {
    const arranged = arrangeAttemptSnapshot(snapshot, {
      shuffleQuestions: false,
      shuffleOptions: false,
      random: () => 0,
    });
    expect(arranged.map((item) => item.section)).toEqual(["reading", "reading", "listening", "listening"]);
    expect(arranged.map((item) => item.position)).toEqual([1, 2, 3, 4]);
    expect(arranged.map((item) => item.id)).toEqual(["reading-1", "reading-2", "listening-21", "listening-22"]);
  });

  it("shuffles inside a section but never across the reading and listening blocks", () => {
    let cursor = 0;
    const sequence = [0.9, 0.1, 0.9, 0.1];
    const arranged = arrangeAttemptSnapshot(
      [question(1, "reading"), question(2, "reading"), question(3, "listening"), question(4, "listening")],
      {
        shuffleQuestions: true,
        shuffleOptions: false,
        random: () => sequence[cursor++] ?? 0,
      },
    );
    expect(arranged.slice(0, 2).every((item) => item.section === "reading")).toBe(true);
    expect(arranged.slice(2).every((item) => item.section === "listening")).toBe(true);
    expect(arranged.map((item) => item.position)).toEqual([1, 2, 3, 4]);
    expect(arranged.map((item) => item.id)).not.toEqual(["reading-1", "reading-2", "listening-3", "listening-4"]);
  });

  it("shuffles options without losing the correct answer or changing option ids", () => {
    let cursor = 0;
    const arranged = arrangeAttemptSnapshot([question(1, "reading", 1)], {
      shuffleQuestions: false,
      shuffleOptions: true,
      random: () => {
        cursor += 1;
        return cursor === 1 ? 0.99 : 0;
      },
    });
    const options = arranged[0]!.options;
    expect(options.filter((option) => option.isCorrect)).toHaveLength(1);
    expect(options.map((option) => option.id).sort()).toEqual(["reading-1-o1", "reading-1-o2", "reading-1-o3", "reading-1-o4"]);
    expect(options.map((option) => option.position)).toEqual([1, 2, 3, 4]);
    expect(options[0]!.id).not.toBe("reading-1-o1");
  });

  it("does not mutate the source snapshot", () => {
    const source = [question(1, "reading", 2)];
    arrangeAttemptSnapshot(source, { shuffleQuestions: true, shuffleOptions: true, random: () => 0.5 });
    expect(source[0]!.position).toBe(1);
    expect(source[0]!.options.map((option) => option.position)).toEqual([1, 2, 3, 4]);
  });
});
