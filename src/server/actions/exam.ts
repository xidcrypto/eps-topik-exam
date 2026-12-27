"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  attemptIdSchema,
  audioPlaySchema,
  saveAnswerSchema,
  startAttemptSchema,
  startCategoryPracticeSchema,
  type SaveAnswerState,
  type StartAttemptState,
} from "@/lib/validation/exam";
import { hasTrustedOrigin } from "@/server/auth/origin";
import { requireUser } from "@/server/auth/session";
import {
  completeCurrentSection,
  recordAudioPlay,
  saveAnswer,
  startAttempt,
  startCategoryPractice,
  submitAttempt,
} from "@/server/services/exam";

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

async function guardStudentMutation() {
  if (!await hasTrustedOrigin()) throw new Error("Permintaan tidak valid.");
  return requireUser();
}

export async function startSimulationAction(
  _prev: StartAttemptState,
  formData: FormData,
): Promise<StartAttemptState> {
  let attemptId: string | undefined;
  try {
    const user = await guardStudentMutation();
    const parsed = startAttemptSchema.safeParse({
      packageId: formString(formData, "packageId"),
      mode: formString(formData, "mode") || "simulation",
    });
    if (!parsed.success) {
      return { message: parsed.error.issues[0]?.message ?? "Data tidak valid." };
    }
    const result = await startAttempt({
      userId: user.id,
      packageId: parsed.data.packageId,
      mode: parsed.data.mode,
    });
    if (!result.ok) return { message: result.message };
    attemptId = result.attemptId;
  } catch {
    return { message: "Gagal memulai ujian. Coba lagi." };
  }
  revalidatePath("/dashboard");
  revalidatePath("/practice");
  revalidatePath("/history");
  redirect(`/exam/${attemptId}`);
}

export async function startCategoryPracticeAction(
  _prev: StartAttemptState,
  formData: FormData,
): Promise<StartAttemptState> {
  let attemptId: string | undefined;
  try {
    const user = await guardStudentMutation();
    const parsed = startCategoryPracticeSchema.safeParse({
      categoryId: formString(formData, "categoryId"),
    });
    if (!parsed.success) {
      return { message: parsed.error.issues[0]?.message ?? "Data tidak valid." };
    }
    const result = await startCategoryPractice({
      userId: user.id,
      categoryId: parsed.data.categoryId,
    });
    if (!result.ok) return { message: result.message };
    attemptId = result.attemptId;
  } catch {
    return { message: "Gagal memulai latihan. Coba lagi." };
  }
  revalidatePath("/dashboard");
  revalidatePath("/practice");
  redirect(`/exam/${attemptId}`);
}

export async function saveAnswerAction(input: {
  attemptId: string;
  questionId: string;
  optionId?: string | null;
  flagged?: boolean;
}): Promise<SaveAnswerState> {
  try {
    const user = await guardStudentMutation();
    const parsed = saveAnswerSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: "Data jawaban tidak valid." };
    const result = await saveAnswer({
      attemptId: parsed.data.attemptId,
      userId: user.id,
      questionId: parsed.data.questionId,
      optionId: parsed.data.optionId,
      flagged: parsed.data.flagged,
    });
    if (!result.ok) return { ok: false, message: result.message };
    return {
      ok: true,
      updatedAt: result.updatedAt,
      locked: result.locked,
      feedback: result.feedback,
    };
  } catch {
    return { ok: false, message: "Gagal menyimpan jawaban." };
  }
}

export async function recordAudioPlayAction(input: {
  attemptId: string;
  questionId: string;
}): Promise<SaveAnswerState> {
  try {
    const user = await guardStudentMutation();
    const parsed = audioPlaySchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: "Data tidak valid." };
    const result = await recordAudioPlay({
      attemptId: parsed.data.attemptId,
      userId: user.id,
      questionId: parsed.data.questionId,
    });
    if (!result.ok) return { ok: false, message: result.message };
    return { ok: true, audioPlays: result.audioPlays };
  } catch {
    return { ok: false, message: "Gagal mencatat pemutaran audio." };
  }
}

export async function completeSectionAction(formData: FormData): Promise<void> {
  const user = await guardStudentMutation();
  const parsed = attemptIdSchema.safeParse({ attemptId: formString(formData, "attemptId") });
  if (!parsed.success) throw new Error("Percobaan tidak valid.");
  const result = await completeCurrentSection({
    attemptId: parsed.data.attemptId,
    userId: user.id,
  });
  if (!result.ok) throw new Error(result.message);
  revalidatePath(`/exam/${parsed.data.attemptId}`);
  if (result.status !== "in_progress") {
    revalidatePath("/dashboard");
    revalidatePath("/history");
    redirect(`/results/${parsed.data.attemptId}`);
  }
  redirect(`/exam/${parsed.data.attemptId}`);
}

export async function submitAttemptAction(formData: FormData): Promise<void> {
  const user = await guardStudentMutation();
  const parsed = attemptIdSchema.safeParse({ attemptId: formString(formData, "attemptId") });
  if (!parsed.success) throw new Error("Percobaan tidak valid.");
  const result = await submitAttempt({
    attemptId: parsed.data.attemptId,
    userId: user.id,
  });
  if (!result.ok) throw new Error(result.message);
  revalidatePath(`/exam/${parsed.data.attemptId}`);
  revalidatePath("/dashboard");
  revalidatePath("/history");
  redirect(`/results/${parsed.data.attemptId}`);
}
