import "server-only";
import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, inArray, like, or, sql } from "drizzle-orm";
import { previewCsvImport } from "@/lib/csv";
import {
  categorySchema,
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
  questions,
  type PackageConfig,
} from "@/server/db/schema";
import { mediaExists } from "./media";
import { writeAuditLog } from "./audit";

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
} = {}) {
  const page = Math.max(filters.page ?? 1, 1);
  const pageSize = Math.min(Math.max(filters.pageSize ?? 20, 1), 100);
  const conditions = [];
  if (filters.status) conditions.push(eq(questions.status, filters.status));
  if (filters.section) conditions.push(eq(categories.section, filters.section));
  if (filters.q?.trim()) {
    const term = `%${filters.q.trim()}%`;
    conditions.push(or(like(questions.prompt, term), like(categories.name, term)));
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
    .orderBy(desc(questions.updatedAt))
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
): Promise<{ ok: true; id: string } | { ok: false; state: QuestionFormState }> {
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

  if (existingId) {
    const [current] = await db.select({ id: questions.id }).from(questions).where(eq(questions.id, existingId));
    if (!current) return { ok: false, state: { message: "Soal tidak ditemukan." } };
  }

  await db.transaction(async (tx) => {
    if (existingId) {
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
  });

  await writeAuditLog({
    actorId,
    action: existingId ? "question.update" : "question.create",
    target: id,
    meta: { status: parsed.data.status },
  });
  return { ok: true, id };
}

export async function deleteQuestion(id: string, actorId: string) {
  const [linked] = await db.select({ packageId: packageQuestions.packageId })
    .from(packageQuestions).where(eq(packageQuestions.questionId, id)).limit(1);
  if (linked) return { ok: false as const, message: "Soal masih ada di paket. Lepas dari paket dulu." };
  await db.delete(questions).where(eq(questions.id, id));
  await writeAuditLog({ actorId, action: "question.delete", target: id });
  return { ok: true as const };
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
  await db.update(questions).set({ status, updatedAt: new Date() }).where(eq(questions.id, id));
  await writeAuditLog({ actorId, action: "question.status", target: id, meta: { status } });
  return { ok: true as const };
}

export async function listPackages(filters: { status?: "draft" | "published"; q?: string } = {}) {
  const conditions = [];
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
    })
    .from(packageQuestions)
    .innerJoin(questions, eq(questions.id, packageQuestions.questionId))
    .innerJoin(categories, eq(categories.id, questions.categoryId))
    .where(eq(packageQuestions.packageId, id))
    .orderBy(asc(packageQuestions.position));
  return { ...pack, questions: linked };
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
      .select({ id: questions.id, status: questions.status, section: categories.section })
      .from(questions)
      .innerJoin(categories, eq(categories.id, questions.categoryId))
      .where(inArray(questions.id, questionIds));
    if (found.length !== questionIds.length) {
      return { ok: false, state: { errors: { questionIds: ["Beberapa soal tidak ditemukan."] } } };
    }
    if (parsed.data.status === "published") {
      const unpublished = found.filter((row) => row.status !== "published");
      if (unpublished.length) {
        return { ok: false, state: { message: "Paket terbit hanya boleh berisi soal yang sudah dipublikasikan." } };
      }
      for (const section of parsed.data.config.sectionOrder) {
        const countForSection = found.filter((row) => row.section === section).length;
        if (countForSection === 0) {
          return { ok: false, state: { message: `Paket terbit membutuhkan setidaknya satu soal ${section}.` } };
        }
      }
    }
  } else if (parsed.data.status === "published") {
    return { ok: false, state: { message: "Paket terbit membutuhkan soal." } };
  }

  const now = new Date();
  const id = existingId ?? randomUUID();
  const config: PackageConfig = parsed.data.config ?? DEFAULT_PACKAGE_CONFIG;

  await db.transaction(async (tx) => {
    if (existingId) {
      const [current] = await tx.select({ id: packages.id }).from(packages).where(eq(packages.id, existingId));
      if (!current) throw new Error("NOT_FOUND");
      await tx.update(packages).set({
        title: parsed.data.title,
        description: emptyToNull(parsed.data.description),
        config,
        status: parsed.data.status,
        updatedAt: now,
      }).where(eq(packages.id, existingId));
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

  await writeAuditLog({
    actorId,
    action: existingId ? "package.update" : "package.create",
    target: id,
    meta: { status: parsed.data.status, questionCount: questionIds.length },
  });
  return { ok: true, id };
}

export async function deletePackage(id: string, actorId: string) {
  await db.delete(packages).where(eq(packages.id, id));
  await writeAuditLog({ actorId, action: "package.delete", target: id });
  return { ok: true as const };
}

export async function importCsvRows(text: string, actorId: string): Promise<CsvImportState> {
  const previewState = previewCsvImport(text);
  if (!previewState.preview) return previewState;
  const valid = previewState.preview.filter((row) => row.ok && row.data);
  if (!valid.length) return { ...previewState, message: "Tidak ada baris valid untuk diimpor." };

  let imported = 0;
  await db.transaction(async (tx) => {
    const categoryCache = new Map<string, string>();
    const existing = await tx.select().from(categories);
    for (const category of existing) {
      categoryCache.set(`${category.section}:${category.name.toLowerCase()}`, category.id);
    }

    for (const row of valid) {
      const data = row.data!;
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

  await writeAuditLog({ actorId, action: "questions.csv_import", target: "questions", meta: { imported } });
  return {
    preview: previewState.preview,
    imported,
    message: `${imported} soal diimpor sebagai draf.`,
  };
}

export async function getAdminContentStats() {
  const [questionStats] = await db.select({ total: count() }).from(questions);
  const [publishedQuestions] = await db.select({ total: count() }).from(questions).where(eq(questions.status, "published"));
  const [packageStats] = await db.select({ total: count() }).from(packages);
  const [publishedPackages] = await db.select({ total: count() }).from(packages).where(eq(packages.status, "published"));
  const [categoryStats] = await db.select({ total: count() }).from(categories);
  const [mediaStats] = await db.select({ total: count() }).from(media);
  return {
    questions: Number(questionStats?.total ?? 0),
    publishedQuestions: Number(publishedQuestions?.total ?? 0),
    packages: Number(packageStats?.total ?? 0),
    publishedPackages: Number(publishedPackages?.total ?? 0),
    categories: Number(categoryStats?.total ?? 0),
    media: Number(mediaStats?.total ?? 0),
  };
}
