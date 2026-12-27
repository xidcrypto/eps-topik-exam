import { describe, expect, it } from "vitest";
import { DEFAULT_PACKAGE_CONFIG } from "@/lib/package-config";
import {
  ANSWER_DEADLINE_TOLERANCE_MS,
  computeCategoryStats,
  isSectionExpired,
  isWithinAnswerWindow,
  mergeCategoryStats,
  scoreAttempt,
  toClientQuestions,
  toRevealedQuestions,
} from "@/lib/scoring";

const snapshot = [
  {
    id: "q1",
    section: "reading" as const,
    options: [
      { id: "o1", isCorrect: false },
      { id: "o2", isCorrect: true },
      { id: "o3", isCorrect: false },
      { id: "o4", isCorrect: false },
    ],
  },
  {
    id: "q2",
    section: "listening" as const,
    options: [
      { id: "a1", isCorrect: true },
      { id: "a2", isCorrect: false },
      { id: "a3", isCorrect: false },
      { id: "a4", isCorrect: false },
    ],
  },
];

describe("scoreAttempt", () => {
  it("scores correct answers by section using package points", () => {
    const scores = scoreAttempt(
      snapshot,
      new Map([
        ["q1", "o2"],
        ["q2", "a2"],
      ]),
      DEFAULT_PACKAGE_CONFIG,
    );
    expect(scores.correctCount).toBe(1);
    expect(scores.answeredCount).toBe(2);
    expect(scores.bySection.reading).toBe(2.5);
    expect(scores.bySection.listening).toBeUndefined();
    expect(scores.total).toBe(2.5);
    expect(scores.maxTotal).toBe(5);
    expect(scores.passed).toBe(false);
  });

  it("marks pass when total meets passing score", () => {
    const scores = scoreAttempt(
      snapshot,
      new Map([
        ["q1", "o2"],
        ["q2", "a1"],
      ]),
      { pointsPerQuestion: 50, passingScore: 80 },
    );
    expect(scores.total).toBe(100);
    expect(scores.passed).toBe(true);
  });

  it("treats missing answers as incorrect without crashing", () => {
    const scores = scoreAttempt(snapshot, new Map(), DEFAULT_PACKAGE_CONFIG);
    expect(scores.total).toBe(0);
    expect(scores.answeredCount).toBe(0);
    expect(scores.correctCount).toBe(0);
  });
});

describe("deadline windows", () => {
  it("allows writes only within the 5 second tolerance", () => {
    const deadline = new Date("2026-01-01T12:00:00.000Z");
    expect(isWithinAnswerWindow(deadline, new Date(deadline.getTime() + ANSWER_DEADLINE_TOLERANCE_MS))).toBe(true);
    expect(isWithinAnswerWindow(deadline, new Date(deadline.getTime() + ANSWER_DEADLINE_TOLERANCE_MS + 1))).toBe(false);
    expect(isSectionExpired(deadline, new Date(deadline.getTime() + 1))).toBe(true);
    expect(isSectionExpired(deadline, new Date(deadline.getTime() - 1))).toBe(false);
  });
});

describe("client payload stripping", () => {
  const full = [
    {
      id: "q1",
      position: 1,
      section: "reading" as const,
      categoryId: "c1",
      categoryName: "어휘",
      prompt: "질문",
      passage: null,
      imageId: null,
      audioId: null,
      explanation: "비밀 해설",
      options: [
        { id: "o1", position: 1, text: "A", imageId: null, isCorrect: false },
        { id: "o2", position: 2, text: "B", imageId: null, isCorrect: true },
        { id: "o3", position: 3, text: "C", imageId: null, isCorrect: false },
        { id: "o4", position: 4, text: "D", imageId: null, isCorrect: false },
      ],
    },
  ];

  it("never includes isCorrect or explanation during an active attempt", () => {
    const client = toClientQuestions(full);
    expect(client[0]).not.toHaveProperty("explanation");
    expect(JSON.stringify(client)).not.toContain("isCorrect");
    expect(JSON.stringify(client)).not.toContain("비밀 해설");
    expect(client[0]?.options.every((option) => !("isCorrect" in option))).toBe(true);
  });

  it("reveals keys only after finish or for locked practice ids", () => {
    const revealed = toRevealedQuestions(full);
    expect(revealed[0]?.explanation).toBe("비밀 해설");
    expect(revealed[0]?.options.some((option) => option.isCorrect === true)).toBe(true);

    const partial = toRevealedQuestions(full, new Set());
    expect(partial[0]?.explanation).toBeNull();
    expect(partial[0]?.options.every((option) => option.isCorrect === undefined)).toBe(true);

    const lockedOnly = toRevealedQuestions(full, new Set(["q1"]));
    expect(lockedOnly[0]?.explanation).toBe("비밀 해설");
    expect(lockedOnly[0]?.options.some((option) => option.isCorrect === true)).toBe(true);
  });
});

describe("category stats", () => {
  const categorySnapshot = [
    {
      id: "q1",
      categoryId: "c-vocab",
      categoryName: "어휘",
      section: "reading" as const,
      options: [
        { id: "o1", isCorrect: false },
        { id: "o2", isCorrect: true },
      ],
    },
    {
      id: "q2",
      categoryId: "c-vocab",
      categoryName: "어휘",
      section: "reading" as const,
      options: [
        { id: "p1", isCorrect: true },
        { id: "p2", isCorrect: false },
      ],
    },
    {
      id: "q3",
      categoryId: "c-listen",
      categoryName: "듣기 기초",
      section: "listening" as const,
      options: [
        { id: "l1", isCorrect: true },
        { id: "l2", isCorrect: false },
      ],
    },
  ];

  it("computes per-category rates and sorts weakest first", () => {
    const stats = computeCategoryStats(
      categorySnapshot,
      new Map([
        ["q1", "o2"],
        ["q2", "p2"],
        ["q3", "l2"],
      ]),
    );
    expect(stats).toHaveLength(2);
    expect(stats[0]?.categoryId).toBe("c-listen");
    expect(stats[0]?.correct).toBe(0);
    expect(stats[0]?.total).toBe(1);
    expect(stats[0]?.rate).toBe(0);
    expect(stats[1]?.categoryId).toBe("c-vocab");
    expect(stats[1]?.correct).toBe(1);
    expect(stats[1]?.total).toBe(2);
    expect(stats[1]?.rate).toBe(0.5);
  });

  it("merges history rows by weighted totals", () => {
    const merged = mergeCategoryStats([
      { categoryId: "c1", categoryName: "A", section: "reading", correct: 1, total: 2, rate: 0.5 },
      { categoryId: "c1", categoryName: "A", section: "reading", correct: 0, total: 2, rate: 0 },
      { categoryId: "c2", categoryName: "B", section: "listening", correct: 3, total: 3, rate: 1 },
    ]);
    expect(merged.find((row) => row.categoryId === "c1")?.rate).toBe(0.25);
    expect(merged.find((row) => row.categoryId === "c2")?.rate).toBe(1);
    expect(merged[0]?.categoryId).toBe("c1");
  });
});
