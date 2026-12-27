"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { passwordSchema } from "@/lib/validation/auth";
import { hasTrustedOrigin } from "@/server/auth/origin";
import { hashPassword } from "@/server/auth/password";
import { requireAdmin } from "@/server/auth/session";
import { db } from "@/server/db";
import { sessions, users } from "@/server/db/schema";
import { writeAuditLog } from "@/server/services/audit";

export type MemberActionState = {
  ok?: boolean;
  message?: string;
};

async function guard() {
  if (!(await hasTrustedOrigin())) return { ok: false as const, message: "Permintaan tidak valid." };
  const admin = await requireAdmin();
  return { ok: true as const, admin };
}

export async function setMemberActiveAction(
  _prev: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  try {
    const g = await guard();
    if (!g.ok) return g;
    const userId = String(formData.get("userId") ?? "");
    const active = String(formData.get("active") ?? "") === "1";
    if (!z.string().uuid().safeParse(userId).success) return { ok: false, message: "Anggota tidak valid." };

    const [target] = await db.select().from(users).where(eq(users.id, userId));
    if (!target) return { ok: false, message: "Anggota tidak ditemukan." };
    if (target.id === g.admin.id) return { ok: false, message: "Anda tidak dapat menonaktifkan akun sendiri." };
    if (target.role === "admin" && !active) {
      return { ok: false, message: "Nonaktifkan admin lain tidak diizinkan lewat panel ini." };
    }

    await db.update(users).set({ active, updatedAt: new Date() }).where(eq(users.id, userId));
    if (!active) {
      await db.delete(sessions).where(eq(sessions.userId, userId));
    }
    await writeAuditLog({
      actorId: g.admin.id,
      action: active ? "member.activate" : "member.deactivate",
      target: userId,
      meta: { email: target.email, previous: target.active, next: active },
    });
    revalidatePath("/admin/members");
    revalidatePath(`/admin/members/${userId}`);
    return { ok: true, message: active ? "Akun diaktifkan." : "Akun dinonaktifkan dan sesi dicabut." };
  } catch {
    return { ok: false, message: "Gagal mengubah status anggota." };
  }
}

export async function resetMemberPasswordAction(
  _prev: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  try {
    const g = await guard();
    if (!g.ok) return g;
    const userId = String(formData.get("userId") ?? "");
    const password = String(formData.get("password") ?? "");
    if (!z.string().uuid().safeParse(userId).success) return { ok: false, message: "Anggota tidak valid." };
    const parsed = passwordSchema.safeParse(password);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Kata sandi tidak valid." };
    }

    const [target] = await db.select().from(users).where(eq(users.id, userId));
    if (!target) return { ok: false, message: "Anggota tidak ditemukan." };

    const passwordHash = await hashPassword(parsed.data);
    await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, userId));
    await db.delete(sessions).where(eq(sessions.userId, userId));
    await writeAuditLog({
      actorId: g.admin.id,
      action: "member.reset_password",
      target: userId,
      meta: { email: target.email },
    });
    revalidatePath(`/admin/members/${userId}`);
    return { ok: true, message: "Kata sandi diganti dan semua sesi dicabut." };
  } catch {
    return { ok: false, message: "Gagal mengatur ulang kata sandi." };
  }
}

export async function revokeMemberSessionsAction(
  _prev: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  try {
    const g = await guard();
    if (!g.ok) return g;
    const userId = String(formData.get("userId") ?? "");
    if (!z.string().uuid().safeParse(userId).success) return { ok: false, message: "Anggota tidak valid." };
    const [target] = await db.select().from(users).where(eq(users.id, userId));
    if (!target) return { ok: false, message: "Anggota tidak ditemukan." };

    await db.delete(sessions).where(eq(sessions.userId, userId));
    await writeAuditLog({
      actorId: g.admin.id,
      action: "member.revoke_sessions",
      target: userId,
      meta: { email: target.email },
    });
    revalidatePath(`/admin/members/${userId}`);
    return { ok: true, message: "Semua sesi anggota dicabut." };
  } catch {
    return { ok: false, message: "Gagal mencabut sesi." };
  }
}
