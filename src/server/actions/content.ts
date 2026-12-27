"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type {
  CategoryFormState,
  CsvImportState,
  PackageFormState,
  QuestionFormState,
} from "@/lib/validation/content";
import { hasTrustedOrigin } from "@/server/auth/origin";
import { requireAdmin } from "@/server/auth/session";
import { typedDeleteConfirmed } from "@/lib/admin-security";
import { previewCsvImport } from "@/lib/csv";
import { previewMappedRecords } from "@/lib/import-sheet";
import {
  applyMapping,
  missingRequiredFields,
  parseImportFile,
  parseImportMapping,
  suggestMapping,
} from "@/lib/import-sheet";
import {
  autosaveQuestionDraft,
  createCategory,
  deleteCategory,
  deletePackage,
  deleteQuestion,
  duplicateQuestion,
  importCsvRows,
  importMappedQuestionRows,
  restoreQuestionRevision,
  restorePackages,
  restoreQuestions,
  savePackage,
  softDeletePackages,
  saveQuestion,
  setQuestionStatus,
  softDeleteQuestions,
} from "@/server/services/content";
import { deleteMedia, restoreMedia, saveUploadedMedia } from "@/server/services/media";
import { DEFAULT_PACKAGE_CONFIG } from "@/lib/package-config";

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function formNullableId(formData: FormData, key: string) {
  const value = formString(formData, key).trim();
  return value ? value : null;
}

async function guardMutation() {
  if (!await hasTrustedOrigin()) throw new Error("Permintaan tidak valid.");
  return requireAdmin();
}

export async function createCategoryAction(_prev: CategoryFormState, formData: FormData): Promise<CategoryFormState> {
  try {
    const admin = await guardMutation();
    const result = await createCategory({
      name: formString(formData, "name"),
      section: formString(formData, "section"),
    }, admin.id);
    if (!result.ok) return result.state;
    revalidatePath("/admin");
    revalidatePath("/admin/questions");
    revalidatePath("/admin/categories");
    return { message: "Kategori ditambahkan." };
  } catch {
    return { message: "Gagal menyimpan kategori." };
  }
}

export async function deleteCategoryAction(formData: FormData) {
  const admin = await guardMutation();
  const id = formString(formData, "id");
  const result = await deleteCategory(id, admin.id);
  if (!result.ok) throw new Error(result.message);
  revalidatePath("/admin/categories");
  revalidatePath("/admin/questions");
}

function questionPayload(formData: FormData, status?: string) {
  const options = [1, 2, 3, 4].map((position) => ({
    position,
    text: formString(formData, `option${position}`),
    imageId: formNullableId(formData, `option${position}ImageId`),
    isCorrect: formString(formData, "correct") === String(position),
  }));
  return {
    categoryId: formString(formData, "categoryId"),
    prompt: formString(formData, "prompt"),
    passage: formString(formData, "passage"),
    explanation: formString(formData, "explanation"),
    imageId: formNullableId(formData, "imageId"),
    audioId: formNullableId(formData, "audioId"),
    status: status ?? (formString(formData, "status") || "draft"),
    options,
  };
}

export async function saveQuestionAction(existingId: string | undefined, _prev: QuestionFormState, formData: FormData): Promise<QuestionFormState> {
  const fromForm = formString(formData, "questionId").trim();
  let id = existingId || fromForm || undefined;
  try {
    const admin = await guardMutation();
    const result = await saveQuestion(questionPayload(formData), admin.id, id);
    if (!result.ok) return result.state;
    id = result.id;
  } catch {
    return { message: "Gagal menyimpan soal." };
  }
  revalidatePath("/admin/questions");
  revalidatePath(`/admin/questions/${id}`);
  redirect(`/admin/questions/${id}?saved=1`);
}

export async function autosaveQuestionDraftAction(
  existingId: string | undefined,
  formData: FormData,
): Promise<{ ok: true; id: string; revised: boolean } | { ok: false; message: string }> {
  try {
    const admin = await guardMutation();
    const fromForm = formString(formData, "questionId").trim();
    const result = await autosaveQuestionDraft(questionPayload(formData, "draft"), admin.id, existingId || fromForm || undefined);
    if (!result.ok) return result;
    revalidatePath("/admin/questions");
    revalidatePath(`/admin/questions/${result.id}`);
    return result;
  } catch {
    return { ok: false, message: "Gagal menyimpan draf." };
  }
}

export async function duplicateQuestionAction(formData: FormData) {
  const admin = await guardMutation();
  const result = await duplicateQuestion(formString(formData, "id"), admin.id);
  if (!result.ok) throw new Error(result.message);
  revalidatePath("/admin/questions");
  redirect(`/admin/questions/${result.id}?duplicated=1`);
}

export async function restoreQuestionRevisionAction(formData: FormData) {
  const admin = await guardMutation();
  const id = formString(formData, "id");
  const result = await restoreQuestionRevision(id, formString(formData, "revisionId"), admin.id);
  if (!result.ok) throw new Error(result.message);
  revalidatePath("/admin/questions");
  revalidatePath(`/admin/questions/${id}`);
  redirect(`/admin/questions/${id}?restored=1`);
}

export async function deleteQuestionAction(formData: FormData) {
  const admin = await guardMutation();
  const id = formString(formData, "id");
  if (formString(formData, "restore") === "1") {
    await restoreQuestions([id], admin.id);
    revalidatePath("/admin/questions");
    redirect("/admin/questions?trash=1");
  }
  const result = await deleteQuestion(id, admin.id);
  if (!result.ok) throw new Error(result.message);
  revalidatePath("/admin/questions");
  redirect("/admin/questions");
}

export async function bulkQuestionsAction(formData: FormData) {
  const admin = await guardMutation();
  const intent = formString(formData, "intent");
  const ids = formData.getAll("ids").filter((value): value is string => typeof value === "string" && value.length > 0);
  if (intent === "delete") {
    if (!typedDeleteConfirmed(formString(formData, "confirmPhrase"))) {
      throw new Error("Ketik HAPUS untuk menghapus soal.");
    }
    await softDeleteQuestions(ids, admin.id);
  } else if (intent === "restore") {
    await restoreQuestions(ids, admin.id);
  } else {
    throw new Error("Tindakan tidak dikenal.");
  }
  revalidatePath("/admin/questions");
}

export async function setQuestionStatusAction(formData: FormData) {
  const admin = await guardMutation();
  const id = formString(formData, "id");
  const status = formString(formData, "status") as "draft" | "published";
  const result = await setQuestionStatus(id, status, admin.id);
  if (!result.ok) throw new Error(result.message);
  revalidatePath("/admin/questions");
  revalidatePath(`/admin/questions/${id}`);
}

export async function savePackageAction(existingId: string | undefined, _prev: PackageFormState, formData: FormData): Promise<PackageFormState> {
  let id = existingId;
  try {
    const admin = await guardMutation();
    const questionIds = formData.getAll("questionIds").filter((value): value is string => typeof value === "string" && value.length > 0);
    const sectionOrderRaw = formString(formData, "sectionOrder") || "reading,listening";
    const sectionOrder = sectionOrderRaw.split(",").map((part) => part.trim()).filter(Boolean);
    const result = await savePackage({
      title: formString(formData, "title"),
      description: formString(formData, "description"),
      status: formString(formData, "status") || "draft",
      questionIds,
      config: {
        sectionOrder,
        sectionDurationsMinutes: {
          reading: Number(formString(formData, "readingDuration") || DEFAULT_PACKAGE_CONFIG.sectionDurationsMinutes.reading),
          listening: Number(formString(formData, "listeningDuration") || DEFAULT_PACKAGE_CONFIG.sectionDurationsMinutes.listening),
        },
        pointsPerQuestion: Number(formString(formData, "pointsPerQuestion") || DEFAULT_PACKAGE_CONFIG.pointsPerQuestion),
        passingScore: Number(formString(formData, "passingScore") || DEFAULT_PACKAGE_CONFIG.passingScore),
      },
    }, admin.id, existingId);
    if (!result.ok) return result.state;
    id = result.id;
  } catch {
    return { message: "Gagal menyimpan paket." };
  }
  revalidatePath("/admin/packages");
  revalidatePath(`/admin/packages/${id}`);
  redirect(`/admin/packages/${id}?saved=1`);
}

export async function deletePackageAction(formData: FormData) {
  const admin = await guardMutation();
  const id = formString(formData, "id");
  if (formString(formData, "restore") === "1") {
    await restorePackages([id], admin.id);
    revalidatePath("/admin/packages");
    revalidatePath(`/admin/packages/${id}`);
    redirect("/admin/packages?trash=1");
  }
  const result = await deletePackage(id, admin.id);
  if (!result.ok) throw new Error(result.message);
  revalidatePath("/admin/packages");
  redirect("/admin/packages");
}

export async function bulkPackagesAction(formData: FormData) {
  const admin = await guardMutation();
  const intent = formString(formData, "intent");
  const ids = formData.getAll("ids").filter((value): value is string => typeof value === "string" && value.length > 0);
  if (intent === "delete") {
    if (!typedDeleteConfirmed(formString(formData, "confirmPhrase"))) {
      throw new Error("Ketik HAPUS untuk menghapus paket.");
    }
    await softDeletePackages(ids, admin.id);
  } else if (intent === "restore") {
    await restorePackages(ids, admin.id);
  } else {
    throw new Error("Tindakan tidak dikenal.");
  }
  revalidatePath("/admin/packages");
}

export async function previewCsvAction(_prev: CsvImportState, formData: FormData): Promise<CsvImportState> {
  try {
    await guardMutation();
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) return { message: "Pilih berkas CSV." };
    if (file.size > 2 * 1024 * 1024) return { message: "CSV maksimal 2 MB." };
    const text = await file.text();
    return previewCsvImport(text);
  } catch {
    return { message: "Gagal membaca CSV." };
  }
}

export async function importCsvAction(_prev: CsvImportState, formData: FormData): Promise<CsvImportState> {
  try {
    const admin = await guardMutation();
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) return { message: "Pilih berkas CSV." };
    if (file.size > 2 * 1024 * 1024) return { message: "CSV maksimal 2 MB." };
    const text = await file.text();
    const result = await importCsvRows(text, admin.id);
    revalidatePath("/admin/questions");
    revalidatePath("/admin/categories");
    return result;
  } catch {
    return { message: "Gagal mengimpor CSV." };
  }
}

const IMPORT_MAX_BYTES = 2 * 1024 * 1024;

async function readImportTable(formData: FormData) {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false as const, message: "Pilih berkas CSV atau Excel." };
  if (file.size > IMPORT_MAX_BYTES) return { ok: false as const, message: "Berkas maksimal 2 MB." };
  const name = file.name || "import.csv";
  const lower = name.toLowerCase();
  if (!lower.endsWith(".csv") && !lower.endsWith(".xlsx")) {
    return { ok: false as const, message: "Gunakan berkas .csv atau .xlsx." };
  }
  try {
    const table = parseImportFile(Buffer.from(await file.arrayBuffer()), name);
    if (!table.headers.length) return { ok: false as const, message: "Berkas tidak punya kolom." };
    return { ok: true as const, table };
  } catch {
    return { ok: false as const, message: "Berkas tidak dapat dibaca. Simpan ulang sebagai CSV atau Excel .xlsx." };
  }
}

function mappingFromForm(formData: FormData) {
  try {
    return parseImportMapping(JSON.parse(formString(formData, "mapping")));
  } catch {
    return null;
  }
}

export type ImportInspect = {
  headers: string[];
  samples: string[][];
  rowCount: number;
  truncated: boolean;
  suggested: ReturnType<typeof suggestMapping>;
};

export async function inspectImportAction(formData: FormData): Promise<{ ok: true; inspect: ImportInspect } | { ok: false; message: string }> {
  try {
    await guardMutation();
    const read = await readImportTable(formData);
    if (!read.ok) return read;
    return {
      ok: true,
      inspect: {
        headers: read.table.headers,
        samples: read.table.rows.slice(0, 3),
        rowCount: read.table.rows.length,
        truncated: read.table.truncated,
        suggested: suggestMapping(read.table.headers),
      },
    };
  } catch {
    return { ok: false, message: "Gagal membaca berkas." };
  }
}

export async function previewMappedImportAction(_prev: CsvImportState, formData: FormData): Promise<CsvImportState> {
  try {
    await guardMutation();
    const read = await readImportTable(formData);
    if (!read.ok) return { message: read.message };
    const mapping = mappingFromForm(formData);
    if (!mapping) return { message: "Pemetaan kolom tidak valid." };
    const missing = missingRequiredFields(mapping);
    if (missing.length) return { message: `Petakan kolom wajib: ${missing.join(", ")}.` };
    const preview = previewMappedRecords(applyMapping(read.table.rows, mapping));
    return {
      ...preview,
      message: read.table.truncated ? `${preview.message} Hanya 500 baris pertama yang dibaca.` : preview.message,
    };
  } catch {
    return { message: "Gagal memeriksa berkas." };
  }
}

export async function importMappedAction(_prev: CsvImportState, formData: FormData): Promise<CsvImportState> {
  try {
    const admin = await guardMutation();
    const read = await readImportTable(formData);
    if (!read.ok) return { message: read.message };
    const mapping = mappingFromForm(formData);
    if (!mapping) return { message: "Pemetaan kolom tidak valid." };
    const missing = missingRequiredFields(mapping);
    if (missing.length) return { message: `Petakan kolom wajib: ${missing.join(", ")}.` };
    const result = await importMappedQuestionRows(applyMapping(read.table.rows, mapping), admin.id);
    revalidatePath("/admin/questions");
    revalidatePath("/admin/categories");
    return result;
  } catch {
    return { message: "Gagal mengimpor soal." };
  }
}

export async function uploadMediaAction(formData: FormData) {
  const admin = await guardMutation();
  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false as const, message: "Berkas tidak valid." };
  const result = await saveUploadedMedia(file, admin.id);
  if (result.ok) {
    revalidatePath("/admin/media");
    revalidatePath("/admin/questions");
  }
  return result;
}

export async function deleteMediaAction(formData: FormData) {
  const admin = await guardMutation();
  const id = formString(formData, "id");
  const result = formString(formData, "restore") === "1"
    ? await restoreMedia(id, admin.id)
    : await deleteMedia(id, admin.id);
  if (!result.ok) throw new Error(result.message);
  revalidatePath("/admin/media");
}
