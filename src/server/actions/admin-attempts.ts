"use server";

import { revalidatePath } from "next/cache";
import { attemptIdSchema } from "@/lib/validation/exam";
import { hasTrustedOrigin } from "@/server/auth/origin";
import { requireAdmin } from "@/server/auth/session";
import { adminForceEndAttempt, adminResetAttempt } from "@/server/services/exam";
import { writeAuditLog } from "@/server/services/audit";

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function adminForceEndAttemptAction(formData: FormData) {
  if (!(await hasTrustedOrigin())) throw new Error("Permintaan tidak valid.");
  const admin = await requireAdmin();
  const parsed = attemptIdSchema.safeParse({ attemptId: formString(formData, "attemptId") });
  if (!parsed.success) throw new Error("Percobaan tidak valid.");

  const result = await adminForceEndAttempt({
    attemptId: parsed.data.attemptId,
    actorId: admin.id,
  });
  if (!result.ok) throw new Error(result.message);

  await writeAuditLog({
    actorId: admin.id,
    action: "attempt.force_end",
    target: `attempt:${parsed.data.attemptId}`,
    meta: { status: result.status },
  });

  revalidatePath(`/admin/results/${parsed.data.attemptId}`);
  revalidatePath("/admin/results");
}

export async function adminResetAttemptAction(formData: FormData) {
  if (!(await hasTrustedOrigin())) throw new Error("Permintaan tidak valid.");
  const admin = await requireAdmin();
  const parsed = attemptIdSchema.safeParse({ attemptId: formString(formData, "attemptId") });
  if (!parsed.success) throw new Error("Percobaan tidak valid.");

  const result = await adminResetAttempt({ attemptId: parsed.data.attemptId });
  if (!result.ok) throw new Error(result.message);

  await writeAuditLog({
    actorId: admin.id,
    action: "attempt.reset",
    target: `attempt:${parsed.data.attemptId}`,
    meta: {},
  });

  revalidatePath(`/admin/results/${parsed.data.attemptId}`);
  revalidatePath("/admin/results");
}
