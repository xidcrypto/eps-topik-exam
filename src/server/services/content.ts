import "server-only";
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { and, asc, count, desc, eq, inArray, isNull, isNotNull, like, or, sql } from "drizzle-orm";
import { previewCsvImport } from "@/lib/csv";
import { previewMappedRecords } from "@/lib/import-sheet";
import { packageCompleteness } from "@/lib/package-completeness";
import { questionSnapshotsEqual } from "@/lib/question-snapshot";
import {
  categorySchema,
  csvImportRowSchema,
  packageSchema,
  questionSchema,
  type CategoryFormState,
  type CsvImportState,
  type PackageFormState,
  type QuestionFormState,
} from "@/lib/validation/content";
import { db } from "@/server/db";
import {
  DEFAULT_PACKAGE_CONFIG,
  categories,
  media,
  options,
  packageQuestions,
  packages,
  questionRevisions,
  questions,
  users,
  type PackageConfig,
  type QuestionRevisionSnapshot,
} from "@/server/db/schema";
import { mediaExists } from "./media";
import { getSettingsGroup } from "./settings";
import { writeAuditLog } from "./audit";

function snapshotFromQuestion(data: {
  categoryId: string;
  prompt: string;
  passage?: string | null;
  explanation?: string | null;
  imageId?: string | null;
  audioId?: string | null;
  status: "draft" | "published";
  options: Array<{ position: number; text?: string | null; imageId?: string | null; isCorrect: boolean }>;
}): QuestionRevisionSnapshot {
  return {
    categoryId: data.categoryId,
    prompt: data.prompt,
    passage: emptyToNull(data.passage),
    explanation: emptyToNull(data.explanation),
    imageId: data.imageId || null,
    audioId: data.audioId || null,
    status: data.status,
    options: data.options.map((option) => ({
      position: option.position,
      text: emptyToNull(option.text),
      imageId: option.imageId || null,
      isCorrect: option.isCorrect,
    })),
  };
}

async function recordQuestionRevision(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  questionId: string,
  actorId: string,
  snapshot: QuestionRevisionSnapshot,
) {
  const [latest] = await tx
    .select({ snapshot: questionRevisions.snapshot })
    .from(questionRevisions)
    .where(eq(questionRevisions.questionId, questionId))
    .orderBy(desc(questionRevisions.createdAt))
    .limit(1);
  if (latest && questionSnapshotsEqual(latest.snapshot, snapshot)) return false;
  await tx.insert(questionRevisions).values({
    id: randomUUID(),
    questionId,
    actorId,
    snapshot,
    createdAt: new Date(),
  });
  return true;
}

function emptyToNull(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export async function listCategories(section?: "reading" | "listening") {
  const query = db.select().from(categories).orderBy(asc(categories.section), asc(categories.name));
  if (section) return query.where(eq(categories.section, section));
  return query;
}

export async function createCategory(input: unknown, actorId: string): Promise<{ ok: true; id: string } | { ok: false; state: CategoryFormState }> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { ok: false, state: { errors: parsed.error.flatten().fieldErrors } };
  const id = randomUUID();
  try {
    await db.insert(categories).values({
      id,
      name: parsed.data.name,
      section: parsed.data.section,
      createdAt: new Date(),
    });
  } catch (error) {
    const cause = error as { code?: string; cause?: { code?: string } };
    if (cause.code === "ER_DUP_ENTRY" || cause.cause?.code === "ER_DUP_ENTRY") {
      return { ok: false, state: { message: "Kategori dengan nama itu sudah ada di bagian yang sama." } };
    }
    throw error;
  }
  await writeAuditLog({ actorId, action: "category.create", target: id, meta: parsed.data });
  return { ok: true, id };
}

export async function deleteCategory(id: string, actorId: string) {
  const [existing] = await db.select({ id: categories.id }).from(categories).where(eq(categories.id, id));
  if (!existing) return { ok: false as const, message: "Kategori tidak ditemukan." };
  const [used] = await db.select({ id: questions.id }).from(questions).where(eq(questions.categoryId, id)).limit(1);
  if (used) return { ok: false as const, message: "Kategori masih dipakai soal." };
  await db.delete(categories).where(eq(categories.id, id));
  await writeAuditLog({ actorId, action: "category.delete", target: id });
  return { ok: true as const };
}

export async function listQuestions(filters: {
  q?: string;
  status?: "draft" | "published";
  section?: "reading" | "listening";
  page?: number;
  pageSize?: number;
  sort?: "updated" | "prompt" | "status";
  dir?: "asc" | "desc";
  trash?: boolean;
} = {}) {
  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 20, 1), 100);
  const conditions = [filters.trash ? isNotNull(questions.deletedAt) : isNull(questions.deletedAt)];
  if (filters.status) conditions.push(eq(questions.status, filters.status));
  if (filters.section) conditions.push(eq(categories.section, filters.section));
  if (filters.q?.trim()) {
    const term = `%${filters.q.trim()}%`;
    const match = or(like(questions.prompt, term), like(categories.name, term));
    if (match) conditions.push(match);
  }
  const where = conditions.length ? and(...conditions) : undefined;

  const [totalRow] = await db
    .select({ total: count() })
    .from(questions)
    .innerJoin(categories, eq(categories.id, questions.categoryId))
    .where(where);
  const rows = await db
    .select({
      id: questions.id,
      prompt: questions.prompt,
      status: questions.status,
      updatedAt: questions.updatedAt,
      categoryId: categories.id,
      categoryName: categories.name,
      section: categories.section,
      audioId: questions.audioId,
      imageId: questions.imageId,
    })
    .from(questions)
    .innerJoin(categories, eq(categories.id, questions.categoryId))
    .where(where)
    .orderBy(
      (filters.dir === "asc" ? asc : desc)(
        filters.sort === "prompt" ? questions.prompt : filters.sort === "status" ? questions.status : questions.updatedAt,
      ),
    )
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return {
    rows: rows.map((row) => ({
      ...row,
      hasAudio: Boolean(row.audioId),
      hasImage: Boolean(row.imageId),
    })),
    total: Number(totalRow?.total ?? 0),
    page,
    pageSize,
  };
}

export async function getQuestionDetail(id: string) {
  const [question] = await db
    .select({
      id: questions.id,
      categoryId: questions.categoryId,
      prompt: questions.prompt,
      passage: questions.passage,
      explanation: questions.explanation,
      imageId: questions.imageId,
      audioId: questions.audioId,
      status: questions.status,
      deletedAt: questions.deletedAt,
      createdAt: questions.createdAt,
      updatedAt: questions.updatedAt,
      categoryName: categories.name,
      section: categories.section,
    })
    .from(questions)
    .innerJoin(categories, eq(categories.id, questions.categoryId))
    .where(eq(questions.id, id));
  if (!question) return null;
  const optionRows = await db.select().from(options).where(eq(options.questionId, id)).orderBy(asc(options.position));
  return { ...question, options: optionRows };
}

async function assertMediaLinks(imageId?: string | null, audioId?: string | null, optionImageIds: Array<string | null | undefined> = []) {
  if (imageId && !(await mediaExists(imageId, "image"))) throw new Error("INVALID_IMAGE");
  if (audioId && !(await mediaExists(audioId, "audio"))) throw new Error("INVALID_AUDIO");
  for (const optionImageId of optionImageIds) {
    if (optionImageId && !(await mediaExists(optionImageId, "image"))) throw new Error("INVALID_OPTION_IMAGE");
  }
}

export async function saveQuestion(
  input: unknown,
  actorId: string,
  existingId?: string,
  flags?: { draftOnly?: boolean },
): Promise<{ ok: true; id: string; revised: boolean } | { ok: false; state: QuestionFormState }> {
  const parsed = questionSchema.safeParse(input);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      ok: false,
      state: {
        message: flat.formErrors[0],
        errors: {
          ...flat.fieldErrors,
          options: flat.formErrors.length ? flat.formErrors : flat.fieldErrors.options,
        },
      },
    };
  }

  const [category] = await db.select().from(categories).where(eq(categories.id, parsed.data.categoryId));
  if (!category) return { ok: false, state: { errors: { categoryId: ["Kategori tidak ditemukan."] } } };
  if (category.section === "listening" && !parsed.data.audioId) {
    // Listening can be draft without audio, but published needs audio.
    if (parsed.data.status === "published") {
      return { ok: false, state: { errors: { audioId: ["Soal listening terbit membutuhkan audio."] } } };
    }
  }

  try {
    await assertMediaLinks(
      parsed.data.imageId,
      parsed.data.audioId,
      parsed.data.options.map((option) => option.imageId),
    );
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "INVALID_IMAGE") return { ok: false, state: { errors: { imageId: ["Gambar soal tidak valid."] } } };
    if (code === "INVALID_AUDIO") return { ok: false, state: { errors: { audioId: ["Audio soal tidak valid."] } } };
    if (code === "INVALID_OPTION_IMAGE") return { ok: false, state: { errors: { options: ["Gambar pilihan tidak valid."] } } };
    throw error;
  }

  const now = new Date();
  const id = existingId ?? randomUUID();
  let blocked: "missing" | "published" | null = null;
  let revised = false;

  await db.transaction(async (tx) => {
    if (existingId) {
      const [current] = await tx
        .select({ id: questions.id, status: questions.status, deletedAt: questions.deletedAt })
        .from(questions)
        .where(eq(questions.id, existingId))
        .for("update");
      if (!current || current.deletedAt) {
        blocked = "missing";
        return;
      }
      if (flags?.draftOnly && current.status === "published") {
        blocked = "published";
        return;
      }
      await tx.update(questions).set({
        categoryId: parsed.data.categoryId,
        prompt: parsed.data.prompt,
        passage: emptyToNull(parsed.data.passage),
        explanation: emptyToNull(parsed.data.explanation),
        imageId: parsed.data.imageId || null,
        audioId: parsed.data.audioId || null,
        status: parsed.data.status,
        updatedAt: now,
      }).where(eq(questions.id, existingId));
      await tx.delete(options).where(eq(options.questionId, existingId));
    } else {
      await tx.insert(questions).values({
        id,
        categoryId: parsed.data.categoryId,
        prompt: parsed.data.prompt,
        passage: emptyToNull(parsed.data.passage),
        explanation: emptyToNull(parsed.data.explanation),
        imageId: parsed.data.imageId || null,
        audioId: parsed.data.audioId || null,
        status: parsed.data.status,
        createdAt: now,
        updatedAt: now,
      });
    }

    await tx.insert(options).values(parsed.data.options.map((option) => ({
      id: randomUUID(),
      questionId: id,
      position: option.position,
      text: emptyToNull(option.text),
      imageId: option.imageId || null,
      isCorrect: option.isCorrect,
    })));
    revised = await recordQuestionRevision(tx, id, actorId, snapshotFromQuestion(parsed.data));
  });

  if (blocked === "missing") return { ok: false, state: { message: "Soal tidak ditemukan." } };
  if (blocked === "published") {
    return { ok: false, state: { message: "Soal terbit tidak disimpan otomatis." } };
  }

  if (!(flags?.draftOnly && existingId && !revised)) {
    await writeAuditLog({
      actorId,
      action: flags?.draftOnly ? "question.autosave" : existingId ? "question.update" : "question.create",
      target: id,
      meta: { status: parsed.data.status },
    });
  }
  return { ok: true, id, revised };
}

export async function deleteQuestion(id: string, actorId: string) {
  return softDeleteQuestions([id], actorId).then((result) =>
    result.deleted ? { ok: true as const } : { ok: false as const, message: result.message ?? "Soal tidak dapat dihapus." },
  );
}

export async function softDeleteQuestions(ids: string[], actorId: string) {
  const unique = [...new Set(ids)].slice(0, 100);
  if (!unique.length) return { deleted: 0, skipped: 0, message: "Tidak ada soal yang dipilih." };
  const linked = await db
    .select({ questionId: packageQuestions.questionId })
    .from(packageQuestions)
    .where(inArray(packageQuestions.questionId, unique));
  const blocked = new Set(linked.map((row) => row.questionId));
  const removable = unique.filter((id) => !blocked.has(id));
  if (removable.length) {
    const before = await db
      .select({ id: questions.id, status: questions.status, deletedAt: questions.deletedAt })
      .from(questions)
      .where(inArray(questions.id, removable));
    const now = new Date();
    await db
      .update(questions)
      .set({ deletedAt: now, status: "draft", updatedAt: now })
      .where(and(inArray(questions.id, removable), isNull(questions.deletedAt)));
    await writeAuditLog({
      actorId,
      action: "question.soft_delete",
      target: removable.join(",").slice(0, 240),
      meta: {
        before: before.map((row) => ({ id: row.id, status: row.status, deletedAt: row.deletedAt?.toISOString() ?? null })),
        after: { deletedAt: now.toISOString(), status: "draft" },
      },
    });
  }
  return {
    deleted: removable.length,
    skipped: blocked.size,
    message: blocked.size ? "Soal yang masih ada di paket tidak dihapus." : undefined,
  };
}

export async function restoreQuestions(ids: string[], actorId: string) {
  const unique = [...new Set(ids)].slice(0, 100);
  if (!unique.length) return { restored: 0 };
  const before = await db
    .select({ id: questions.id, deletedAt: questions.deletedAt })
    .from(questions)
    .where(and(inArray(questions.id, unique), isNotNull(questions.deletedAt)));
  if (!before.length) return { restored: 0 };
  await db
    .update(questions)
    .set({ deletedAt: null, updatedAt: new Date() })
    .where(inArray(questions.id, before.map((row) => row.id)));
  await writeAuditLog({
    actorId,
    action: "question.restore",
    target: before.map((row) => row.id).join(",").slice(0, 240),
    meta: {
      before: before.map((row) => ({ id: row.id, deletedAt: row.deletedAt?.toISOString() ?? null })),
      after: { deletedAt: null },
    },
  });
  return { restored: before.length };
}

export async function setQuestionStatus(id: string, status: "draft" | "published", actorId: string) {
  const detail = await getQuestionDetail(id);
  if (!detail) return { ok: false as const, message: "Soal tidak ditemukan." };
  if (status === "published") {
    if (detail.section === "listening" && !detail.audioId) {
      return { ok: false as const, message: "Soal listening terbit membutuhkan audio." };
    }
    const correct = detail.options.filter((option) => option.isCorrect).length;
    if (detail.options.length !== 4 || correct !== 1) {
      return { ok: false as const, message: "Soal harus punya 4 pilihan dan satu jawaban benar." };
    }
  }
  await db.transaction(async (tx) => {
    await tx.update(questions).set({ status, updatedAt: new Date() }).where(eq(questions.id, id));
    await recordQuestionRevision(tx, id, actorId, snapshotFromQuestion({
      categoryId: detail.categoryId,
      prompt: detail.prompt,
      passage: detail.passage,
      explanation: detail.explanation,
      imageId: detail.imageId,
      audioId: detail.audioId,
      status,
      options: detail.options,
    }));
  });
  await writeAuditLog({
    actorId,
    action: "question.status",
    target: id,
    meta: { before: { status: detail.status }, after: { status } },
  });
  return { ok: true as const };
}

export async function autosaveQuestionDraft(input: unknown, actorId: string, existingId?: string) {
  const body = typeof input === "object" && input !== null ? { ...input, status: "draft" } : { status: "draft" };
  const result = await saveQuestion(body, actorId, existingId, { draftOnly: true });
  if (!result.ok) {
    return { ok: false as const, message: result.state.message ?? result.state.errors?.prompt?.[0] ?? "Draf belum lengkap." };
  }
  return { ok: true as const, id: result.id, revised: result.revised };
}

export async function duplicateQuestion(id: string, actorId: string) {
  const detail = await getQuestionDetail(id);
  if (!detail) return { ok: false as const, message: "Soal tidak ditemukan." };
  const result = await saveQuestion({
    categoryId: detail.categoryId,
    prompt: detail.prompt,
    passage: detail.passage ?? "",
    explanation: detail.explanation ?? "",
    imageId: detail.imageId,
    audioId: detail.audioId,
    status: "draft",
    options: detail.options.map((option) => ({
      position: option.position,
      text: option.text ?? "",
      imageId: option.imageId,
      isCorrect: option.isCorrect,
    })),
  }, actorId);
  if (!result.ok) return { ok: false as const, message: result.state.message ?? "Gagal menduplikasi soal." };
  await writeAuditLog({
    actorId,
    action: "question.duplicate",
    target: result.id,
    meta: { sourceId: id, after: { status: "draft" } },
  });
  return { ok: true as const, id: result.id };
}

export async function listQuestionRevisions(questionId: string, limit = 20) {
  const rows = await db
    .select({
      id: questionRevisions.id,
      snapshot: questionRevisions.snapshot,
      createdAt: questionRevisions.createdAt,
      actorName: users.name,
    })
    .from(questionRevisions)
    .leftJoin(users, eq(users.id, questionRevisions.actorId))
    .where(eq(questionRevisions.questionId, questionId))
    .orderBy(desc(questionRevisions.createdAt))
    .limit(limit);
  return rows.map((row) => ({
    id: row.id,
    createdAt: row.createdAt,
    actorName: row.actorName,
    status: row.snapshot.status,
    prompt: row.snapshot.prompt,
  }));
}

export async function restoreQuestionRevision(questionId: string, revisionId: string, actorId: string) {
  const [revision] = await db
    .select()
    .from(questionRevisions)
    .where(and(eq(questionRevisions.id, revisionId), eq(questionRevisions.questionId, questionId)));
  if (!revision) return { ok: false as const, message: "Versi tidak ditemukan." };
  const before = await getQuestionDetail(questionId);
  if (!before || before.deletedAt) return { ok: false as const, message: "Soal tidak ditemukan." };
  const snapshot = revision.snapshot;
  const result = await saveQuestion({
    categoryId: snapshot.categoryId,
    prompt: snapshot.prompt,
    passage: snapshot.passage ?? "",
    explanation: snapshot.explanation ?? "",
    imageId: snapshot.imageId,
    audioId: snapshot.audioId,
    status: snapshot.status,
    options: snapshot.options.map((option) => ({
      position: option.position,
      text: option.text ?? "",
      imageId: option.imageId,
      isCorrect: option.isCorrect,
    })),
  }, actorId, questionId);
  if (!result.ok) return { ok: false as const, message: result.state.message ?? "Gagal memulihkan versi." };
  await writeAuditLog({
    actorId,
    action: "question.restore_revision",
    target: questionId,
    meta: {
      revisionId,
      before: { status: before.status, prompt: before.prompt },
      after: { status: snapshot.status, prompt: snapshot.prompt },
    },
  });
  return { ok: true as const };
}

export async function listPackages(filters: { status?: "draft" | "published"; q?: string; trash?: boolean } = {}) {
  const conditions = [filters.trash ? isNotNull(packages.deletedAt) : isNull(packages.deletedAt)];
  if (filters.status) conditions.push(eq(packages.status, filters.status));
  if (filters.q?.trim()) conditions.push(like(packages.title, `%${filters.q.trim()}%`));
  const where = conditions.length ? and(...conditions) : undefined;
  const rows = await db.select({
    id: packages.id,
    title: packages.title,
    description: packages.description,
    status: packages.status,
    config: packages.config,
    updatedAt: packages.updatedAt,
    questionCount: sql<number>`(select count(*) from package_questions pq where pq.package_id = ${packages.id})`,
  }).from(packages).where(where).orderBy(desc(packages.updatedAt));
  return rows;
}

export async function getPackageDetail(id: string) {
  const [pack] = await db.select().from(packages).where(eq(packages.id, id));
  if (!pack) return null;
  const linked = await db
    .select({
      questionId: packageQuestions.questionId,
      position: packageQuestions.position,
      prompt: questions.prompt,
      status: questions.status,
      section: categories.section,
      categoryName: categories.name,
      audioId: questions.audioId,
      deletedAt: questions.deletedAt,
    })
    .from(packageQuestions)
    .innerJoin(questions, eq(questions.id, packageQuestions.questionId))
    .innerJoin(categories, eq(categories.id, questions.categoryId))
    .where(eq(packageQuestions.packageId, id))
    .orderBy(asc(packageQuestions.position));
  return { ...pack, questions: linked };
}

export async function listQuestionsForPackage(includeIds: string[] = []) {
  const columns = {
    id: questions.id,
    prompt: questions.prompt,
    status: questions.status,
    categoryName: categories.name,
    section: categories.section,
    audioId: questions.audioId,
    deletedAt: questions.deletedAt,
  };
  const base = await db
    .select(columns)
    .from(questions)
    .innerJoin(categories, eq(categories.id, questions.categoryId))
    .where(isNull(questions.deletedAt))
    .orderBy(desc(questions.updatedAt))
    .limit(400);
  const have = new Set(base.map((row) => row.id));
  const missing = includeIds.filter((id) => !have.has(id));
  const extra = missing.length
    ? await db
      .select(columns)
      .from(questions)
      .innerJoin(categories, eq(categories.id, questions.categoryId))
      .where(and(inArray(questions.id, missing), isNull(questions.deletedAt)))
    : [];
  const [totalRow] = await db.select({ total: count() }).from(questions).where(isNull(questions.deletedAt));
  const rows = [...extra, ...base].map((row) => ({
    id: row.id,
    prompt: row.prompt,
    status: row.status,
    categoryName: row.categoryName,
    section: row.section,
    hasAudio: Boolean(row.audioId),
  }));
  return { rows, truncated: Number(totalRow?.total ?? 0) > 400 };
}

export async function savePackage(
  input: unknown,
  actorId: string,
  existingId?: string,
): Promise<{ ok: true; id: string } | { ok: false; state: PackageFormState }> {
  const parsed = packageSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, state: { errors: parsed.error.flatten().fieldErrors, message: parsed.error.flatten().formErrors[0] } };
  }

  const questionIds = parsed.data.questionIds;
  if (questionIds.length) {
    const found = await db
      .select({
        id: questions.id,
        status: questions.status,
        section: categories.section,
        audioId: questions.audioId,
        deletedAt: questions.deletedAt,
      })
      .from(questions)
      .innerJoin(categories, eq(categories.id, questions.categoryId))
      .where(inArray(questions.id, questionIds));
    const byId = new Map(found.map((row) => [row.id, row]));
    if (questionIds.some((id) => !byId.has(id))) {
      return { ok: false, state: { errors: { questionIds: ["Beberapa soal tidak ditemukan."] } } };
    }
    const exam = await getSettingsGroup("exam");
    const check = packageCompleteness({
      questions: questionIds.map((id) => {
        const row = byId.get(id)!;
        return {
          id,
          section: row.section,
          status: row.status,
          hasAudio: Boolean(row.audioId),
          trashed: Boolean(row.deletedAt),
        };
      }),
      sectionOrder: parsed.data.config.sectionOrder,
      expected: {
        reading: exam.defaultReadingQuestions,
        listening: exam.defaultListeningQuestions,
      },
    });
    const blocked = check.issues.find((issue) => issue.level === "block")
      ?? (parsed.data.status === "published" ? check.issues.find((issue) => issue.level === "publish") : undefined);
    if (blocked) return { ok: false, state: { message: blocked.text } };
  } else if (parsed.data.status === "published") {
    const exam = await getSettingsGroup("exam");
    const check = packageCompleteness({
      questions: [],
      sectionOrder: parsed.data.config.sectionOrder,
      expected: {
        reading: exam.defaultReadingQuestions,
        listening: exam.defaultListeningQuestions,
      },
    });
    const blocked = check.issues.find((issue) => issue.level === "publish");
    if (blocked) return { ok: false, state: { message: blocked.text } };
  }

  const now = new Date();
  const id = existingId ?? randomUUID();
  const config: PackageConfig = parsed.data.config ?? DEFAULT_PACKAGE_CONFIG;

  try {
    await db.transaction(async (tx) => {
      if (existingId) {
        const [current] = await tx
          .select({ id: packages.id, deletedAt: packages.deletedAt })
          .from(packages)
          .where(eq(packages.id, existingId));
        if (!current) throw new Error("NOT_FOUND");
        if (current.deletedAt) throw new Error("TRASHED");
        await tx.update(packages).set({
          title: parsed.data.title,
          description: emptyToNull(parsed.data.description),
          config,
          status: parsed.data.status,
          updatedAt: now,
        }).where(and(eq(packages.id, existingId), isNull(packages.deletedAt)));
        await tx.delete(packageQuestions).where(eq(packageQuestions.packageId, existingId));
      } else {
        await tx.insert(packages).values({
          id,
          title: parsed.data.title,
          description: emptyToNull(parsed.data.description),
          config,
          status: parsed.data.status,
          createdAt: now,
          updatedAt: now,
        });
      }
      if (questionIds.length) {
        await tx.insert(packageQuestions).values(questionIds.map((questionId, index) => ({
          packageId: id,
          questionId,
          position: index + 1,
        })));
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_FOUND") {
      return { ok: false, state: { message: "Paket tidak ditemukan." } };
    }
    if (error instanceof Error && error.message === "TRASHED") {
      return { ok: false, state: { message: "Paket di sampah tidak dapat disimpan. Pulihkan dulu." } };
    }
    throw error;
  }

  await writeAuditLog({
    actorId,
    action: existingId ? "package.update" : "package.create",
    target: id,
    meta: { status: parsed.data.status, questionCount: questionIds.length },
  });
  return { ok: true, id };
}

export async function softDeletePackages(ids: string[], actorId: string) {
  const unique = [...new Set(ids)].slice(0, 100);
  if (!unique.length) return { deleted: 0, message: "Tidak ada paket yang dipilih." };
  const before = await db
    .select({ id: packages.id, status: packages.status, deletedAt: packages.deletedAt })
    .from(packages)
    .where(and(inArray(packages.id, unique), isNull(packages.deletedAt)));
  if (!before.length) return { deleted: 0, message: "Paket tidak ditemukan." };
  const now = new Date();
  await db
    .update(packages)
    .set({ deletedAt: now, status: "draft", updatedAt: now })
    .where(inArray(packages.id, before.map((row) => row.id)));
  await writeAuditLog({
    actorId,
    action: "package.soft_delete",
    target: before.map((row) => row.id).join(",").slice(0, 240),
    meta: {
      before: before.map((row) => ({ id: row.id, status: row.status, deletedAt: row.deletedAt?.toISOString() ?? null })),
      after: { deletedAt: now.toISOString(), status: "draft" },
    },
  });
  return { deleted: before.length };
}

export async function restorePackages(ids: string[], actorId: string) {
  const unique = [...new Set(ids)].slice(0, 100);
  if (!unique.length) return { restored: 0 };
  const before = await db
    .select({ id: packages.id, deletedAt: packages.deletedAt })
    .from(packages)
    .where(and(inArray(packages.id, unique), isNotNull(packages.deletedAt)));
  if (!before.length) return { restored: 0 };
  await db
    .update(packages)
    .set({ deletedAt: null, updatedAt: new Date() })
    .where(inArray(packages.id, before.map((row) => row.id)));
  await writeAuditLog({
    actorId,
    action: "package.restore",
    target: before.map((row) => row.id).join(",").slice(0, 240),
    meta: {
      before: before.map((row) => ({ id: row.id, deletedAt: row.deletedAt?.toISOString() ?? null })),
      after: { deletedAt: null },
    },
  });
  return { restored: before.length };
}

export async function deletePackage(id: string, actorId: string) {
  const result = await softDeletePackages([id], actorId);
  return result.deleted
    ? { ok: true as const }
    : { ok: false as const, message: result.message ?? "Paket tidak ditemukan." };
}

async function insertImportedQuestions(
  rows: Array<z.infer<typeof csvImportRowSchema>>,
  actorId: string,
  action: string,
) {
  if (!rows.length) return 0;
  let imported = 0;
  await db.transaction(async (tx) => {
    const categoryCache = new Map<string, string>();
    const existing = await tx.select().from(categories);
    for (const category of existing) {
      categoryCache.set(`${category.section}:${category.name.toLowerCase()}`, category.id);
    }

    for (const data of rows) {
      const cacheKey = `${data.section}:${data.category.toLowerCase()}`;
      let categoryId = categoryCache.get(cacheKey);
      if (!categoryId) {
        categoryId = randomUUID();
        await tx.insert(categories).values({
          id: categoryId,
          name: data.category,
          section: data.section,
          createdAt: new Date(),
        });
        categoryCache.set(cacheKey, categoryId);
      }

      const questionId = randomUUID();
      const now = new Date();
      await tx.insert(questions).values({
        id: questionId,
        categoryId,
        prompt: data.prompt,
        passage: emptyToNull(data.passage),
        explanation: emptyToNull(data.explanation),
        status: "draft",
        createdAt: now,
        updatedAt: now,
      });
      await tx.insert(options).values([1, 2, 3, 4].map((position) => ({
        id: randomUUID(),
        questionId,
        position,
        text: data[`option${position}` as "option1" | "option2" | "option3" | "option4"],
        isCorrect: data.correct === position,
      })));
      imported += 1;
    }
  });
  await writeAuditLog({ actorId, action, target: "questions", meta: { imported } });
  return imported;
}

export async function importCsvRows(text: string, actorId: string): Promise<CsvImportState> {
  const previewState = previewCsvImport(text);
  if (!previewState.preview) return previewState;
  const valid = previewState.preview.filter((row) => row.ok && row.data);
  if (!valid.length) return { ...previewState, message: "Tidak ada baris valid untuk diimpor." };
  const imported = await insertImportedQuestions(valid.flatMap((row) => (row.data ? [row.data] : [])), actorId, "questions.csv_import");
  return {
    preview: previewState.preview,
    imported,
    message: `${imported} soal diimpor sebagai draf.`,
  };
}

export async function importMappedQuestionRows(records: Array<Record<string, string>>, actorId: string): Promise<CsvImportState> {
  const previewState = previewMappedRecords(records);
  const valid = (previewState.preview ?? []).filter((row) => row.ok && row.data);
  if (!valid.length) return { ...previewState, message: "Tidak ada baris valid untuk diimpor." };
  const imported = await insertImportedQuestions(valid.flatMap((row) => (row.data ? [row.data] : [])), actorId, "questions.import");
  return {
    preview: previewState.preview,
    imported,
    message: `${imported} soal diimpor sebagai draf. Baris yang error dilewati.`,
  };
}

export async function getAdminContentStats() {
  const [questionStats] = await db.select({ total: count() }).from(questions).where(isNull(questions.deletedAt));
  const [publishedQuestions] = await db
    .select({ total: count() })
    .from(questions)
    .where(and(eq(questions.status, "published"), isNull(questions.deletedAt)));
  const [packageStats] = await db.select({ total: count() }).from(packages).where(isNull(packages.deletedAt));
  const [publishedPackages] = await db
    .select({ total: count() })
    .from(packages)
    .where(and(eq(packages.status, "published"), isNull(packages.deletedAt)));
  const [categoryStats] = await db.select({ total: count() }).from(categories);
  const [mediaStats] = await db.select({ total: count() }).from(media).where(isNull(media.deletedAt));
  return {
    questions: Number(questionStats?.total ?? 0),
    publishedQuestions: Number(publishedQuestions?.total ?? 0),
    packages: Number(packageStats?.total ?? 0),
    publishedPackages: Number(publishedPackages?.total ?? 0),
    categories: Number(categoryStats?.total ?? 0),
    media: Number(mediaStats?.total ?? 0),
  };
}
