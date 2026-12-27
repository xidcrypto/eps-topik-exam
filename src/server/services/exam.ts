import "server-only";
import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import type { PackageConfig } from "@/lib/package-config";
import type { StudentAttemptView } from "@/lib/exam-types";
import {
  ANSWER_DEADLINE_TOLERANCE_MS,
  MAX_AUDIO_PLAYS_PER_QUESTION,
  addMinutes,
  isSectionExpired,
  isWithinAnswerWindow,
  scoreAttempt,
  toClientQuestions,
  toRevealedQuestions,
} from "@/lib/scoring";
import { db } from "@/server/db";
import {
  attemptAnswers,
  attempts,
  categories,
  options,
  packageQuestions,
  packages,
  questions,
  type AttemptScores,
  type AttemptSectionDeadlines,
  type AttemptSnapshotQuestion,
} from "@/server/db/schema";

export type { StudentAttemptView } from "@/lib/exam-types";

type Section = "reading" | "listening";

function sortSnapshot(snapshot: AttemptSnapshotQuestion[]) {
  return [...snapshot].sort((a, b) => a.position - b.position);
}

async function loadPublishedPackageQuestions(packageId: string) {
  const [pack] = await db.select().from(packages).where(and(eq(packages.id, packageId), eq(packages.status, "published")));
  if (!pack) return null;

  const linked = await db
    .select({
      questionId: packageQuestions.questionId,
      position: packageQuestions.position,
      prompt: questions.prompt,
      passage: questions.passage,
      explanation: questions.explanation,
      imageId: questions.imageId,
      audioId: questions.audioId,
      status: questions.status,
      categoryId: categories.id,
      categoryName: categories.name,
      section: categories.section,
    })
    .from(packageQuestions)
    .innerJoin(questions, eq(questions.id, packageQuestions.questionId))
    .innerJoin(categories, eq(categories.id, questions.categoryId))
    .where(eq(packageQuestions.packageId, packageId))
    .orderBy(asc(packageQuestions.position));

  const published = linked.filter((row) => row.status === "published");
  if (!published.length) return { pack, snapshot: [] as AttemptSnapshotQuestion[] };

  const optionRows = await db
    .select()
    .from(options)
    .where(inArray(options.questionId, published.map((row) => row.questionId)))
    .orderBy(asc(options.position));

  const optionsByQuestion = new Map<string, typeof optionRows>();
  for (const option of optionRows) {
    const list = optionsByQuestion.get(option.questionId) ?? [];
    list.push(option);
    optionsByQuestion.set(option.questionId, list);
  }

  const snapshot: AttemptSnapshotQuestion[] = published.map((row) => {
    const opts = optionsByQuestion.get(row.questionId) ?? [];
    return {
      id: row.questionId,
      position: row.position,
      section: row.section,
      categoryId: row.categoryId,
      categoryName: row.categoryName,
      prompt: row.prompt,
      passage: row.passage,
      imageId: row.imageId,
      audioId: row.audioId,
      explanation: row.explanation,
      options: opts.map((option) => ({
        id: option.id,
        position: option.position,
        text: option.text,
        imageId: option.imageId,
        isCorrect: option.isCorrect,
      })),
    };
  });

  return { pack, snapshot: sortSnapshot(snapshot) };
}

function validateSnapshotForConfig(snapshot: AttemptSnapshotQuestion[], config: PackageConfig) {
  if (!snapshot.length) return "Paket tidak memiliki soal terbit.";
  for (const question of snapshot) {
    if (question.options.length !== 4) return "Setiap soal harus punya 4 pilihan.";
    if (question.options.filter((option) => option.isCorrect).length !== 1) {
      return "Setiap soal harus punya tepat satu jawaban benar.";
    }
  }
  for (const section of config.sectionOrder) {
    if (!snapshot.some((question) => question.section === section)) {
      return `Paket membutuhkan soal terbit untuk bagian ${section}.`;
    }
  }
  return null;
}

function deadlineForSection(config: PackageConfig, section: Section, startedAt: Date) {
  const minutes = config.sectionDurationsMinutes[section];
  return addMinutes(startedAt, minutes).toISOString();
}

async function loadAnswers(attemptId: string) {
  return db.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, attemptId));
}

function answersMap(rows: Array<{ questionId: string; optionId: string | null }>) {
  return new Map(rows.map((row) => [row.questionId, row.optionId]));
}

async function finalizeAttempt(
  attempt: typeof attempts.$inferSelect,
  status: "submitted" | "expired",
  now: Date,
) {
  if (attempt.status !== "in_progress") {
    return attempt;
  }
  const rows = await loadAnswers(attempt.id);
  const scores = scoreAttempt(attempt.snapshot, answersMap(rows), attempt.config);
  await db
    .update(attempts)
    .set({
      status,
      scores,
      submittedAt: now,
      currentSection: null,
      sectionStartedAt: null,
      updatedAt: now,
    })
    .where(and(eq(attempts.id, attempt.id), eq(attempts.status, "in_progress")));

  const [fresh] = await db.select().from(attempts).where(eq(attempts.id, attempt.id));
  return fresh ?? { ...attempt, status, scores, submittedAt: now, currentSection: null, sectionStartedAt: null, updatedAt: now };
}

/**
 * Advance past expired sections using server time. Auto-submits when no sections remain.
 * Browser timer is display-only; this is the source of truth.
 */
async function syncAttemptProgress(attempt: typeof attempts.$inferSelect, now = new Date()) {
  if (attempt.status !== "in_progress" || attempt.mode !== "simulation") {
    return attempt;
  }

  let current = attempt;
  const order = current.config.sectionOrder;
  let guard = 0;

  while (current.status === "in_progress" && current.currentSection && guard < 4) {
    guard += 1;
    const section = current.currentSection;
    const deadlineIso = current.sectionDeadlines[section];
    if (!isSectionExpired(deadlineIso, now)) break;

    const index = order.indexOf(section);
    const next = index >= 0 ? order[index + 1] : undefined;
    if (!next) {
      current = await finalizeAttempt(current, "expired", now);
      break;
    }

    const sectionStartedAt = now;
    const sectionDeadlines: AttemptSectionDeadlines = {
      ...current.sectionDeadlines,
      [next]: deadlineForSection(current.config, next, sectionStartedAt),
    };
    await db
      .update(attempts)
      .set({
        currentSection: next,
        sectionStartedAt,
        sectionDeadlines,
        updatedAt: now,
      })
      .where(and(eq(attempts.id, current.id), eq(attempts.status, "in_progress")));

    const [fresh] = await db.select().from(attempts).where(eq(attempts.id, current.id));
    if (!fresh) break;
    current = fresh;
  }

  return current;
}

export async function findActiveAttempt(userId: string, packageId?: string, mode: "simulation" | "practice" = "simulation") {
  const conditions = [
    eq(attempts.userId, userId),
    eq(attempts.status, "in_progress"),
    eq(attempts.mode, mode),
  ];
  if (packageId) conditions.push(eq(attempts.packageId, packageId));
  const [row] = await db
    .select({
      id: attempts.id,
      packageId: attempts.packageId,
      packageTitle: attempts.packageTitle,
      mode: attempts.mode,
      status: attempts.status,
      currentSection: attempts.currentSection,
      startedAt: attempts.startedAt,
      updatedAt: attempts.updatedAt,
    })
    .from(attempts)
    .where(and(...conditions))
    .orderBy(desc(attempts.startedAt))
    .limit(1);
  return row ?? null;
}

export async function listActiveAttemptsForUser(userId: string) {
  return db
    .select({
      id: attempts.id,
      packageId: attempts.packageId,
      packageTitle: attempts.packageTitle,
      mode: attempts.mode,
      status: attempts.status,
      currentSection: attempts.currentSection,
      startedAt: attempts.startedAt,
    })
    .from(attempts)
    .where(and(eq(attempts.userId, userId), eq(attempts.status, "in_progress")))
    .orderBy(desc(attempts.startedAt));
}

export async function startAttempt(input: {
  userId: string;
  packageId: string;
  mode?: "simulation" | "practice";
}): Promise<{ ok: true; attemptId: string; resumed: boolean } | { ok: false; message: string }> {
  const mode = input.mode ?? "simulation";
  const existing = await findActiveAttempt(input.userId, input.packageId, mode);
  if (existing) {
    return { ok: true, attemptId: existing.id, resumed: true };
  }

  const loaded = await loadPublishedPackageQuestions(input.packageId);
  if (!loaded) return { ok: false, message: "Paket tidak ditemukan atau belum diterbitkan." };

  const { pack, snapshot } = loaded;
  const config = pack.config;
  const invalid = validateSnapshotForConfig(snapshot, config);
  if (invalid) return { ok: false, message: invalid };

  const now = new Date();
  const firstSection = config.sectionOrder[0];
  if (!firstSection) return { ok: false, message: "Konfigurasi paket tidak valid." };

  const id = randomUUID();
  const sectionDeadlines: AttemptSectionDeadlines =
    mode === "simulation"
      ? { [firstSection]: deadlineForSection(config, firstSection, now) }
      : {};

  await db.insert(attempts).values({
    id,
    userId: input.userId,
    packageId: pack.id,
    packageTitle: pack.title,
    mode,
    status: "in_progress",
    config,
    snapshot,
    currentSection: firstSection,
    sectionStartedAt: now,
    sectionDeadlines,
    scores: null,
    startedAt: now,
    submittedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  return { ok: true, attemptId: id, resumed: false };
}

function clientAnswers(rows: Array<{
  questionId: string;
  optionId: string | null;
  flagged: boolean;
  audioPlays: number;
  locked: boolean;
  updatedAt: Date;
}>) {
  return Object.fromEntries(
    rows.map((row) => [
      row.questionId,
      {
        optionId: row.optionId,
        flagged: row.flagged,
        audioPlays: row.audioPlays,
        locked: row.locked,
        updatedAt: row.updatedAt.toISOString(),
      },
    ]),
  );
}

export async function getAttemptForStudent(
  attemptId: string,
  userId: string,
): Promise<{ ok: true; attempt: StudentAttemptView } | { ok: false; message: string; status?: number }> {
  const [row] = await db.select().from(attempts).where(eq(attempts.id, attemptId));
  if (!row) return { ok: false, message: "Percobaan tidak ditemukan.", status: 404 };
  if (row.userId !== userId) return { ok: false, message: "Anda tidak dapat membuka percobaan ini.", status: 403 };

  const now = new Date();
  const synced = await syncAttemptProgress(row, now);
  const answerRows = await loadAnswers(synced.id);

  const finished = synced.status !== "in_progress";
  const questionsPayload = finished
    ? toRevealedQuestions(synced.snapshot)
    : toClientQuestions(synced.snapshot);

  // Integrity: mid-attempt payloads must never include keys/explanations.
  if (!finished) {
    for (const question of questionsPayload as ReturnType<typeof toClientQuestions>) {
      if ("explanation" in question && (question as { explanation?: unknown }).explanation) {
        return { ok: false, message: "Kesalahan internal: kunci jawaban bocor.", status: 500 };
      }
      for (const option of question.options) {
        if ("isCorrect" in option && (option as { isCorrect?: unknown }).isCorrect !== undefined) {
          return { ok: false, message: "Kesalahan internal: kunci jawaban bocor.", status: 500 };
        }
      }
    }
  }

  const section = synced.currentSection;
  const deadline = section ? synced.sectionDeadlines[section] ?? null : null;
  const remaining = deadline ? Math.max(0, new Date(deadline).getTime() - now.getTime()) : null;

  return {
    ok: true,
    attempt: {
      id: synced.id,
      packageId: synced.packageId,
      packageTitle: synced.packageTitle,
      mode: synced.mode,
      status: synced.status,
      config: synced.config,
      currentSection: synced.currentSection,
      sectionDeadline: deadline,
      sectionOrder: synced.config.sectionOrder,
      serverNow: now.toISOString(),
      remainingMs: remaining,
      questions: questionsPayload,
      answers: clientAnswers(answerRows),
      scores: synced.scores,
      startedAt: synced.startedAt.toISOString(),
      submittedAt: synced.submittedAt?.toISOString() ?? null,
      maxAudioPlays: MAX_AUDIO_PLAYS_PER_QUESTION,
    },
  };
}

async function getOwnedInProgress(attemptId: string, userId: string) {
  const [row] = await db.select().from(attempts).where(eq(attempts.id, attemptId));
  if (!row) return { ok: false as const, message: "Percobaan tidak ditemukan." };
  if (row.userId !== userId) return { ok: false as const, message: "Anda tidak dapat mengubah percobaan ini." };
  const synced = await syncAttemptProgress(row);
  if (synced.status !== "in_progress") {
    return { ok: false as const, message: "Percobaan sudah selesai.", attempt: synced };
  }
  return { ok: true as const, attempt: synced };
}

export async function saveAnswer(input: {
  attemptId: string;
  userId: string;
  questionId: string;
  optionId?: string | null;
  flagged?: boolean;
}): Promise<{ ok: true; updatedAt: string } | { ok: false; message: string }> {
  const owned = await getOwnedInProgress(input.attemptId, input.userId);
  if (!owned.ok) return { ok: false, message: owned.message };
  const attempt = owned.attempt;
  const now = new Date();

  const question = attempt.snapshot.find((item) => item.id === input.questionId);
  if (!question) return { ok: false, message: "Soal tidak ada dalam percobaan ini." };

  if (attempt.mode === "simulation") {
    if (!attempt.currentSection || question.section !== attempt.currentSection) {
      return { ok: false, message: "Soal di luar bagian yang sedang dikerjakan." };
    }
    const deadline = attempt.sectionDeadlines[attempt.currentSection];
    if (!isWithinAnswerWindow(deadline, now, ANSWER_DEADLINE_TOLERANCE_MS)) {
      await syncAttemptProgress(attempt, now);
      return { ok: false, message: "Waktu bagian ini sudah habis. Jawaban tidak disimpan." };
    }
  }

  if (input.optionId) {
    const validOption = question.options.some((option) => option.id === input.optionId);
    if (!validOption) return { ok: false, message: "Pilihan tidak valid untuk soal ini." };
  }

  const [existing] = await db
    .select()
    .from(attemptAnswers)
    .where(and(eq(attemptAnswers.attemptId, attempt.id), eq(attemptAnswers.questionId, input.questionId)));

  if (existing?.locked) {
    return { ok: false, message: "Jawaban soal ini sudah dikunci." };
  }

  const optionId = input.optionId === undefined ? existing?.optionId ?? null : input.optionId;
  const flagged = input.flagged === undefined ? existing?.flagged ?? false : input.flagged;
  const locked = attempt.mode === "practice" && Boolean(optionId);

  if (existing) {
    await db
      .update(attemptAnswers)
      .set({ optionId, flagged, locked: existing.locked || locked, updatedAt: now })
      .where(and(eq(attemptAnswers.attemptId, attempt.id), eq(attemptAnswers.questionId, input.questionId)));
  } else {
    await db.insert(attemptAnswers).values({
      attemptId: attempt.id,
      questionId: input.questionId,
      optionId,
      flagged,
      audioPlays: 0,
      locked,
      updatedAt: now,
    });
  }

  await db.update(attempts).set({ updatedAt: now }).where(eq(attempts.id, attempt.id));
  return { ok: true, updatedAt: now.toISOString() };
}

export async function recordAudioPlay(input: {
  attemptId: string;
  userId: string;
  questionId: string;
}): Promise<{ ok: true; audioPlays: number; max: number } | { ok: false; message: string }> {
  const owned = await getOwnedInProgress(input.attemptId, input.userId);
  if (!owned.ok) return { ok: false, message: owned.message };
  const attempt = owned.attempt;
  const now = new Date();

  const question = attempt.snapshot.find((item) => item.id === input.questionId);
  if (!question) return { ok: false, message: "Soal tidak ada dalam percobaan ini." };
  if (!question.audioId) return { ok: false, message: "Soal ini tidak memiliki audio." };

  if (attempt.mode === "simulation") {
    if (!attempt.currentSection || question.section !== attempt.currentSection) {
      return { ok: false, message: "Soal di luar bagian yang sedang dikerjakan." };
    }
    const deadline = attempt.sectionDeadlines[attempt.currentSection];
    if (!isWithinAnswerWindow(deadline, now, ANSWER_DEADLINE_TOLERANCE_MS)) {
      return { ok: false, message: "Waktu bagian ini sudah habis." };
    }
  }

  const [existing] = await db
    .select()
    .from(attemptAnswers)
    .where(and(eq(attemptAnswers.attemptId, attempt.id), eq(attemptAnswers.questionId, input.questionId)));

  const currentPlays = existing?.audioPlays ?? 0;
  if (currentPlays >= MAX_AUDIO_PLAYS_PER_QUESTION) {
    return { ok: false, message: `Pemutaran audio maksimal ${MAX_AUDIO_PLAYS_PER_QUESTION} kali.` };
  }

  const next = currentPlays + 1;
  if (existing) {
    await db
      .update(attemptAnswers)
      .set({ audioPlays: next, updatedAt: now })
      .where(and(eq(attemptAnswers.attemptId, attempt.id), eq(attemptAnswers.questionId, input.questionId)));
  } else {
    await db.insert(attemptAnswers).values({
      attemptId: attempt.id,
      questionId: input.questionId,
      optionId: null,
      flagged: false,
      audioPlays: next,
      locked: false,
      updatedAt: now,
    });
  }

  return { ok: true, audioPlays: next, max: MAX_AUDIO_PLAYS_PER_QUESTION };
}

export async function completeCurrentSection(input: {
  attemptId: string;
  userId: string;
}): Promise<{ ok: true; status: string; currentSection: Section | null } | { ok: false; message: string }> {
  const owned = await getOwnedInProgress(input.attemptId, input.userId);
  if (!owned.ok) return { ok: false, message: owned.message };
  const attempt = owned.attempt;
  if (attempt.mode !== "simulation") {
    return { ok: false, message: "Penyelesaian bagian hanya untuk mode simulasi." };
  }
  if (!attempt.currentSection) return { ok: false, message: "Tidak ada bagian aktif." };

  const now = new Date();
  const order = attempt.config.sectionOrder;
  const index = order.indexOf(attempt.currentSection);
  const next = index >= 0 ? order[index + 1] : undefined;

  if (!next) {
    const finalized = await finalizeAttempt(attempt, "submitted", now);
    return { ok: true, status: finalized.status, currentSection: null };
  }

  const sectionStartedAt = now;
  const sectionDeadlines: AttemptSectionDeadlines = {
    ...attempt.sectionDeadlines,
    [next]: deadlineForSection(attempt.config, next, sectionStartedAt),
  };
  await db
    .update(attempts)
    .set({
      currentSection: next,
      sectionStartedAt,
      sectionDeadlines,
      updatedAt: now,
    })
    .where(and(eq(attempts.id, attempt.id), eq(attempts.status, "in_progress")));

  return { ok: true, status: "in_progress", currentSection: next };
}

export async function submitAttempt(input: {
  attemptId: string;
  userId: string;
}): Promise<{ ok: true; status: string; scores: AttemptScores | null } | { ok: false; message: string }> {
  const [row] = await db.select().from(attempts).where(eq(attempts.id, input.attemptId));
  if (!row) return { ok: false, message: "Percobaan tidak ditemukan." };
  if (row.userId !== input.userId) return { ok: false, message: "Anda tidak dapat mengirim percobaan ini." };

  // Idempotent: already finished attempts return stored scores.
  if (row.status !== "in_progress") {
    return { ok: true, status: row.status, scores: row.scores };
  }

  const now = new Date();
  const finalized = await finalizeAttempt(row, "submitted", now);
  return { ok: true, status: finalized.status, scores: finalized.scores };
}

/** Test/helper: read raw attempt including snapshot keys (never expose to clients). */
export async function getAttemptRecord(attemptId: string) {
  const [row] = await db.select().from(attempts).where(eq(attempts.id, attemptId));
  return row ?? null;
}

export async function listAttemptAnswers(attemptId: string) {
  return loadAnswers(attemptId);
}
