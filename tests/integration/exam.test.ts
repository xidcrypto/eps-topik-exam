import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { DEFAULT_PACKAGE_CONFIG } from "@/lib/package-config";
import { ANSWER_DEADLINE_TOLERANCE_MS } from "@/lib/scoring";
import { db, pool } from "@/server/db";
import {
  attemptAnswers,
  attempts,
  categories,
  options,
  packageQuestions,
  packages,
  questions,
  users,
} from "@/server/db/schema";
import {
  getAttemptForStudent,
  getAttemptRecord,
  getWeakestCategoriesForUser,
  listAttemptHistory,
  saveAnswer,
  startAttempt,
  startCategoryPractice,
  submitAttempt,
} from "@/server/services/exam";

const userId = randomUUID();
const otherUserId = randomUUID();
const packageId = randomUUID();
const categoryId = randomUUID();
const questionIds = [randomUUID(), randomUUID()];
const optionIds = [
  [randomUUID(), randomUUID(), randomUUID(), randomUUID()],
  [randomUUID(), randomUUID(), randomUUID(), randomUUID()],
];

beforeAll(async () => {
  const now = new Date();
  await db.insert(users).values([
    {
      id: userId,
      email: `exam-${userId}@example.invalid`,
      passwordHash: "not-a-login-hash",
      name: "Exam Student",
      role: "member",
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: otherUserId,
      email: `exam-other-${otherUserId}@example.invalid`,
      passwordHash: "not-a-login-hash",
      name: "Other Student",
      role: "member",
      active: true,
      createdAt: now,
      updatedAt: now,
    },
  ]);

  await db.insert(categories).values({
    id: categoryId,
    name: `exam-cat-${categoryId.slice(0, 8)}`,
    section: "reading",
    createdAt: now,
  });

  for (const [index, questionId] of questionIds.entries()) {
    await db.insert(questions).values({
      id: questionId,
      categoryId,
      prompt: `문제 ${index + 1}`,
      passage: null,
      explanation: `해설 ${index + 1} — rahasia`,
      imageId: null,
      audioId: null,
      status: "published",
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(options).values(
      optionIds[index]!.map((id, position) => ({
        id,
        questionId,
        position: position + 1,
        text: `선택 ${position + 1}`,
        imageId: null,
        isCorrect: position === 1,
      })),
    );
  }

  await db.insert(packages).values({
    id: packageId,
    title: "Paket Integrasi Exam",
    description: "Fixture",
    config: {
      ...DEFAULT_PACKAGE_CONFIG,
      sectionOrder: ["reading"],
      sectionDurationsMinutes: { reading: 25, listening: 25 },
      pointsPerQuestion: 2.5,
      passingScore: 2.5,
      shuffleQuestions: false,
      shuffleOptions: false,
    },
    status: "published",
    createdAt: now,
    updatedAt: now,
  });
  await db.insert(packageQuestions).values(
    questionIds.map((questionId, index) => ({
      packageId,
      questionId,
      position: index + 1,
    })),
  );
});

afterAll(async () => {
  await db.delete(attempts).where(eq(attempts.userId, userId));
  await db.delete(attempts).where(eq(attempts.userId, otherUserId));
  await db.delete(packageQuestions).where(eq(packageQuestions.packageId, packageId));
  await db.delete(packages).where(eq(packages.id, packageId));
  await db.delete(options).where(eq(options.questionId, questionIds[0]!));
  await db.delete(options).where(eq(options.questionId, questionIds[1]!));
  await db.delete(questions).where(eq(questions.id, questionIds[0]!));
  await db.delete(questions).where(eq(questions.id, questionIds[1]!));
  await db.delete(categories).where(eq(categories.id, categoryId));
  await db.delete(users).where(eq(users.id, userId));
  await db.delete(users).where(eq(users.id, otherUserId));
  await pool.end();
});

describe("exam engine with MySQL", () => {
  it("starts an attempt with a frozen snapshot and resumes the same in-progress row", async () => {
    const first = await startAttempt({ userId, packageId, mode: "simulation" });
    expect(first.ok).toBe(true);
    if (!first.ok) throw new Error("start failed");
    expect(first.resumed).toBe(false);

    const second = await startAttempt({ userId, packageId, mode: "simulation" });
    expect(second.ok).toBe(true);
    if (!second.ok) throw new Error("resume failed");
    expect(second.attemptId).toBe(first.attemptId);
    expect(second.resumed).toBe(true);

    const record = await getAttemptRecord(first.attemptId);
    expect(record?.snapshot).toHaveLength(2);
    expect(record?.snapshot[0]?.options.some((option) => option.isCorrect)).toBe(true);
  });

  it("never leaks answer keys while in progress and rejects other users", async () => {
    const started = await startAttempt({ userId, packageId, mode: "simulation" });
    if (!started.ok) throw new Error("start failed");

    const view = await getAttemptForStudent(started.attemptId, userId);
    expect(view.ok).toBe(true);
    if (!view.ok) throw new Error("view failed");
    expect(view.attempt.status).toBe("in_progress");
    const payload = JSON.stringify(view.attempt);
    expect(payload).not.toContain("isCorrect");
    expect(payload).not.toContain("rahasia");
    expect(payload).not.toContain("explanation");

    const denied = await getAttemptForStudent(started.attemptId, otherUserId);
    expect(denied.ok).toBe(false);
    if (denied.ok) throw new Error("expected deny");
    expect(denied.status).toBe(403);
  });

  it("autosaves answers, rejects late writes past tolerance, and scores idempotently on submit", async () => {
    const started = await startAttempt({ userId, packageId, mode: "simulation" });
    if (!started.ok) throw new Error("start failed");
    const attemptId = started.attemptId;

    const saved = await saveAnswer({
      attemptId,
      userId,
      questionId: questionIds[0]!,
      optionId: optionIds[0]![1],
      flagged: true,
    });
    expect(saved.ok).toBe(true);

    const [answerRow] = await db
      .select()
      .from(attemptAnswers)
      .where(eq(attemptAnswers.attemptId, attemptId));
    expect(answerRow?.optionId).toBe(optionIds[0]![1]);
    expect(answerRow?.flagged).toBe(true);

    // Force deadline into the past beyond tolerance.
    const past = new Date(Date.now() - ANSWER_DEADLINE_TOLERANCE_MS - 2_000).toISOString();
    await db
      .update(attempts)
      .set({ sectionDeadlines: { reading: past }, updatedAt: new Date() })
      .where(eq(attempts.id, attemptId));

    const late = await saveAnswer({
      attemptId,
      userId,
      questionId: questionIds[1]!,
      optionId: optionIds[1]![1],
    });
    expect(late.ok).toBe(false);

    // Restore deadline so submit path is clean, then score.
    const future = new Date(Date.now() + 60_000).toISOString();
    await db
      .update(attempts)
      .set({
        status: "in_progress",
        currentSection: "reading",
        sectionDeadlines: { reading: future },
        scores: null,
        submittedAt: null,
        updatedAt: new Date(),
      })
      .where(eq(attempts.id, attemptId));

    await saveAnswer({
      attemptId,
      userId,
      questionId: questionIds[1]!,
      optionId: optionIds[1]![1],
    });

    const firstSubmit = await submitAttempt({ attemptId, userId });
    expect(firstSubmit.ok).toBe(true);
    if (!firstSubmit.ok) throw new Error("submit failed");
    expect(firstSubmit.scores?.correctCount).toBe(2);
    expect(firstSubmit.scores?.total).toBe(5);
    expect(firstSubmit.scores?.passed).toBe(true);

    const secondSubmit = await submitAttempt({ attemptId, userId });
    expect(secondSubmit.ok).toBe(true);
    if (!secondSubmit.ok) throw new Error("idempotent submit failed");
    expect(secondSubmit.scores).toEqual(firstSubmit.scores);

    const finished = await getAttemptForStudent(attemptId, userId);
    expect(finished.ok).toBe(true);
    if (!finished.ok) throw new Error("finished view failed");
    expect(finished.attempt.status).toBe("submitted");
    expect(finished.attempt.questions[0]).toHaveProperty("explanation");
    expect(finished.attempt.questions[0]?.options.some((option) => option.isCorrect === true)).toBe(true);
    expect(finished.attempt.categoryStats?.some((row) => row.categoryId === categoryId)).toBe(true);

    const history = await listAttemptHistory(userId, { mode: "simulation" });
    expect(history.rows.some((row) => row.id === attemptId)).toBe(true);

    const weakest = await getWeakestCategoriesForUser(userId);
    expect(weakest.some((row) => row.categoryId === categoryId)).toBe(true);
  });

  it("locks practice answers and reveals explanation only for the locked question", async () => {
    const started = await startCategoryPractice({ userId, categoryId });
    expect(started.ok).toBe(true);
    if (!started.ok) throw new Error("category practice start failed");

    const before = await getAttemptForStudent(started.attemptId, userId);
    expect(before.ok).toBe(true);
    if (!before.ok) throw new Error("practice view failed");
    expect(before.attempt.mode).toBe("practice");
    expect(before.attempt.packageId).toBeNull();
    expect(before.attempt.sectionDeadline).toBeNull();
    expect(JSON.stringify(before.attempt)).not.toContain("rahasia");
    expect(JSON.stringify(before.attempt)).not.toContain('"isCorrect":true');

    const locked = await saveAnswer({
      attemptId: started.attemptId,
      userId,
      questionId: questionIds[0]!,
      optionId: optionIds[0]![1],
    });
    expect(locked.ok).toBe(true);
    if (!locked.ok) throw new Error("practice save failed");
    expect(locked.locked).toBe(true);
    expect(locked.feedback?.isCorrect).toBe(true);
    expect(locked.feedback?.explanation).toContain("rahasia");

    const mid = await getAttemptForStudent(started.attemptId, userId);
    expect(mid.ok).toBe(true);
    if (!mid.ok) throw new Error("mid practice view failed");
    const lockedQuestion = mid.attempt.questions.find((q) => q.id === questionIds[0]);
    const unlockedQuestion = mid.attempt.questions.find((q) => q.id === questionIds[1]);
    expect(lockedQuestion?.explanation).toContain("rahasia");
    expect(lockedQuestion?.options.some((option) => option.isCorrect === true)).toBe(true);
    expect(unlockedQuestion?.explanation ?? null).toBeNull();
    expect(unlockedQuestion?.options.every((option) => option.isCorrect === undefined)).toBe(true);

    const relock = await saveAnswer({
      attemptId: started.attemptId,
      userId,
      questionId: questionIds[0]!,
      optionId: optionIds[0]![0],
    });
    expect(relock.ok).toBe(false);

    const submitted = await submitAttempt({ attemptId: started.attemptId, userId });
    expect(submitted.ok).toBe(true);
  });
});
