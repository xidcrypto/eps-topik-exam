"use server";

import { revalidatePath } from "next/cache";
import { settingsGroups, type SettingsGroup } from "@/lib/settings/schema";
import { hasTrustedOrigin } from "@/server/auth/origin";
import { requireAdmin } from "@/server/auth/session";
import { resetSettingsGroup, saveSettingsGroup } from "@/server/services/settings";

export type SettingsActionState = {
  ok?: boolean;
  message?: string;
  group?: SettingsGroup;
};

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function parseJsonField(formData: FormData, key: string): unknown {
  const raw = formString(formData, key);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function isSettingsGroup(value: string): value is SettingsGroup {
  return (settingsGroups as readonly string[]).includes(value);
}

export async function saveSettingsAction(
  _prev: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  try {
    if (!(await hasTrustedOrigin())) return { ok: false, message: "Permintaan tidak valid." };
    const admin = await requireAdmin();
    const groupRaw = formString(formData, "group");
    if (!isSettingsGroup(groupRaw)) return { ok: false, message: "Grup pengaturan tidak valid." };

    const payload = parseJsonField(formData, "payload");
    if (payload === null) return { ok: false, message: "Data pengaturan tidak valid." };

    const result = await saveSettingsGroup({
      group: groupRaw,
      value: payload,
      actorId: admin.id,
    });
    if (!result.ok) return { ok: false, message: result.message, group: groupRaw };

    revalidatePath("/", "layout");
    revalidatePath("/admin/settings");
    return { ok: true, message: "Pengaturan disimpan.", group: groupRaw };
  } catch {
    return { ok: false, message: "Gagal menyimpan pengaturan." };
  }
}

export async function resetSettingsAction(
  _prev: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  try {
    if (!(await hasTrustedOrigin())) return { ok: false, message: "Permintaan tidak valid." };
    const admin = await requireAdmin();
    const groupRaw = formString(formData, "group");
    if (!isSettingsGroup(groupRaw)) return { ok: false, message: "Grup pengaturan tidak valid." };

    await resetSettingsGroup({ group: groupRaw, actorId: admin.id });
    revalidatePath("/", "layout");
    revalidatePath("/admin/settings");
    return { ok: true, message: "Direset ke bawaan.", group: groupRaw };
  } catch {
    return { ok: false, message: "Gagal mereset pengaturan." };
  }
}
