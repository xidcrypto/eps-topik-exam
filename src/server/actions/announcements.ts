"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasTrustedOrigin } from "@/server/auth/origin";
import { requireAdmin } from "@/server/auth/session";
import {
  createAnnouncement,
  deleteAnnouncement,
  updateAnnouncement,
  type AnnouncementStatus,
} from "@/server/services/announcements";
import { writeAuditLog } from "@/server/services/audit";

export type AnnouncementActionState = {
  ok?: boolean;
  message?: string;
};

const statusSchema = z.enum(["draft", "scheduled", "published", "hidden"]);

const saveSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(10_000),
  status: statusSchema,
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
});

function parseOptionalDate(value: string | undefined): Date | null {
  if (!value || !value.trim()) return null;
  // datetime-local → treat as local wall time by appending Z-less ISO; store as Date
  const normalized = value.length === 16 ? `${value}:00` : value;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

async function guard() {
  if (!(await hasTrustedOrigin())) return { ok: false as const, message: "Permintaan tidak valid." };
  const admin = await requireAdmin();
  return { ok: true as const, admin };
}

export async function saveAnnouncementAction(
  _prev: AnnouncementActionState,
  formData: FormData,
): Promise<AnnouncementActionState> {
  try {
    const g = await guard();
    if (!g.ok) return g;

    const parsed = saveSchema.safeParse({
      id: String(formData.get("id") ?? "") || undefined,
      title: String(formData.get("title") ?? ""),
      body: String(formData.get("body") ?? ""),
      status: String(formData.get("status") ?? "draft"),
      startsAt: String(formData.get("startsAt") ?? "") || undefined,
      endsAt: String(formData.get("endsAt") ?? "") || undefined,
    });
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Data tidak valid." };
    }

    const startsAt = parseOptionalDate(parsed.data.startsAt);
    const endsAt = parseOptionalDate(parsed.data.endsAt);
    if (startsAt && endsAt && endsAt < startsAt) {
      return { ok: false, message: "Waktu berakhir harus setelah waktu mulai." };
    }

    const payload = {
      title: parsed.data.title,
      body: parsed.data.body,
      status: parsed.data.status as AnnouncementStatus,
      startsAt,
      endsAt,
    };

    if (parsed.data.id) {
      await updateAnnouncement(parsed.data.id, payload);
      await writeAuditLog({
        actorId: g.admin.id,
        action: "announcement.update",
        target: parsed.data.id,
        meta: { status: payload.status, title: payload.title },
      });
    } else {
      const id = await createAnnouncement(payload);
      await writeAuditLog({
        actorId: g.admin.id,
        action: "announcement.create",
        target: id,
        meta: { status: payload.status, title: payload.title },
      });
    }

    revalidatePath("/admin/announcements");
    revalidatePath("/");
    return { ok: true, message: "Pengumuman disimpan." };
  } catch {
    return { ok: false, message: "Gagal menyimpan pengumuman." };
  }
}

export async function deleteAnnouncementAction(
  _prev: AnnouncementActionState,
  formData: FormData,
): Promise<AnnouncementActionState> {
  try {
    const g = await guard();
    if (!g.ok) return g;
    const id = String(formData.get("id") ?? "");
    if (!z.string().uuid().safeParse(id).success) return { ok: false, message: "ID tidak valid." };
    await deleteAnnouncement(id);
    await writeAuditLog({
      actorId: g.admin.id,
      action: "announcement.delete",
      target: id,
    });
    revalidatePath("/admin/announcements");
    revalidatePath("/");
    return { ok: true, message: "Pengumuman dihapus." };
  } catch {
    return { ok: false, message: "Gagal menghapus pengumuman." };
  }
}

export async function setAnnouncementStatusAction(
  _prev: AnnouncementActionState,
  formData: FormData,
): Promise<AnnouncementActionState> {
  try {
    const g = await guard();
    if (!g.ok) return g;
    const id = String(formData.get("id") ?? "");
    const status = statusSchema.safeParse(String(formData.get("status") ?? ""));
    if (!z.string().uuid().safeParse(id).success || !status.success) {
      return { ok: false, message: "Data tidak valid." };
    }
    const existing = await import("@/server/services/announcements").then((m) => m.getAnnouncement(id));
    if (!existing) return { ok: false, message: "Pengumuman tidak ditemukan." };
    await updateAnnouncement(id, {
      title: existing.title,
      body: existing.body,
      status: status.data,
      startsAt: existing.startsAt ? new Date(existing.startsAt) : null,
      endsAt: existing.endsAt ? new Date(existing.endsAt) : null,
    });
    await writeAuditLog({
      actorId: g.admin.id,
      action: "announcement.status",
      target: id,
      meta: { status: status.data },
    });
    revalidatePath("/admin/announcements");
    revalidatePath("/");
    return { ok: true, message: "Status diperbarui." };
  } catch {
    return { ok: false, message: "Gagal mengubah status." };
  }
}
