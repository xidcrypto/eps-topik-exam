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
import { VIOLATION_TYPES, type ViolationType } from "@/lib/exam-lock";
import { hasTrustedOrigin } from "@/server/auth/origin";
import { requireUser } from "@/server/auth/session";
import {
  assertAttemptDevice,
  completeCurrentSection,
  confirmExamStart,
  getAttemptRecord,
  recordAudioPlay,
  recordExamViolation,
  saveAnswer,
  startAttempt,
  startCategoryPractice,
  submitAttempt,
} from "@/server/services/exam";
import {
  clearDeviceCookie,
  readDeviceCookie,
  setDeviceCookie,
} from "@/server/exam/device-cookie";

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

async function guardStudentMutation() {
  if (!(await hasTrustedOrigin())) throw new Error("Permintaan tidak valid.");
  return requireUser();
}

async function deviceTokenForAttempt(attemptId: string) {
  const cookie = await readDeviceCookie();
  if (!cookie || cookie.attemptId !== attemptId) return null;
  return cookie.token;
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

export async function confirmExamStartAction(
  _prev: { message?: string },
  formData: FormData,
): Promise<{ message?: string }> {
  try {
    const user = await guardStudentMutation();
    const parsed = attemptIdSchema.safeParse({ attemptId: formString(formData, "attemptId") });
    if (!parsed.success) return { message: "Percobaan tidak valid." };

    const existing = await deviceTokenForAttempt(parsed.data.attemptId);
    const result = await confirmExamStart({
      attemptId: parsed.data.attemptId,
      userId: user.id,
      existingDeviceToken: existing,
    });
    if (!result.ok) return { message: result.message };

    await setDeviceCookie(parsed.data.attemptId, result.deviceToken);
    revalidatePath(`/exam/${parsed.data.attemptId}`);
  } catch {
    return { message: "Gagal memulai sesi. Coba lagi." };
  }
  redirect(`/exam/${formString(formData, "attemptId")}`);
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
    if (!parsed.success) return { ok: false, rejected: true, message: "Data jawaban tidak valid." };

    const record = await getAttemptRecord(parsed.data.attemptId);
    if (record && record.userId === user.id) {
      const device = await assertAttemptDevice({
        attempt: record,
        deviceToken: await deviceTokenForAttempt(parsed.data.attemptId),
      });
      if (!device.ok) return { ok: false, rejected: true, message: device.message };
    }

    const result = await saveAnswer({
      attemptId: parsed.data.attemptId,
      userId: user.id,
      questionId: parsed.data.questionId,
      optionId: parsed.data.optionId,
      flagged: parsed.data.flagged,
    });
    if (!result.ok) return { ok: false, rejected: true, message: result.message };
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

    const record = await getAttemptRecord(parsed.data.attemptId);
    if (record && record.userId === user.id) {
      const device = await assertAttemptDevice({
        attempt: record,
        deviceToken: await deviceTokenForAttempt(parsed.data.attemptId),
      });
      if (!device.ok) return { ok: false, message: device.message };
    }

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

export async function recordViolationAction(input: {
  attemptId: string;
  type: string;
  detail?: string;
}): Promise<{ ok: boolean; message?: string; autoSubmitted?: boolean; violationCount?: number }> {
  try {
    const user = await guardStudentMutation();
    if (!attemptIdSchema.safeParse({ attemptId: input.attemptId }).success) {
      return { ok: false, message: "Data tidak valid." };
    }
    if (!(VIOLATION_TYPES as readonly string[]).includes(input.type)) {
      return { ok: false, message: "Jenis pelanggaran tidak valid." };
    }
    const result = await recordExamViolation({
      attemptId: input.attemptId,
      userId: user.id,
      type: input.type as ViolationType,
      detail: input.detail,
      deviceToken: await deviceTokenForAttempt(input.attemptId),
    });
    if (!result.ok) return { ok: false, message: result.message };
    if (result.autoSubmitted) {
      await clearDeviceCookie();
      revalidatePath(`/exam/${input.attemptId}`);
      revalidatePath("/dashboard");
      revalidatePath("/history");
    }
    return {
      ok: true,
      autoSubmitted: result.autoSubmitted,
      violationCount: result.violationCount,
    };
  } catch {
    return { ok: false, message: "Gagal mencatat pelanggaran." };
  }
}

export async function completeSectionAction(formData: FormData): Promise<void> {
  const user = await guardStudentMutation();
  const parsed = attemptIdSchema.safeParse({ attemptId: formString(formData, "attemptId") });
  if (!parsed.success) throw new Error("Percobaan tidak valid.");

  const record = await getAttemptRecord(parsed.data.attemptId);
  if (record && record.userId === user.id) {
    const device = await assertAttemptDevice({
      attempt: record,
      deviceToken: await deviceTokenForAttempt(parsed.data.attemptId),
    });
    if (!device.ok) throw new Error(device.message);
  }

  const result = await completeCurrentSection({
    attemptId: parsed.data.attemptId,
    userId: user.id,
  });
  if (!result.ok) throw new Error(result.message);
  revalidatePath(`/exam/${parsed.data.attemptId}`);
  if (result.status !== "in_progress") {
    await clearDeviceCookie();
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

  const record = await getAttemptRecord(parsed.data.attemptId);
  if (record && record.userId === user.id) {
    const device = await assertAttemptDevice({
      attempt: record,
      deviceToken: await deviceTokenForAttempt(parsed.data.attemptId),
    });
    if (!device.ok) throw new Error(device.message);
  }

  const result = await submitAttempt({
    attemptId: parsed.data.attemptId,
    userId: user.id,
  });
  if (!result.ok) throw new Error(result.message);
  await clearDeviceCookie();
  revalidatePath(`/exam/${parsed.data.attemptId}`);
  revalidatePath("/dashboard");
  revalidatePath("/history");
  redirect(`/results/${parsed.data.attemptId}`);
}
