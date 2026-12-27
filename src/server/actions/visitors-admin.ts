"use server";

import { revalidatePath } from "next/cache";
import { hasTrustedOrigin } from "@/server/auth/origin";
import { requireAdmin } from "@/server/auth/session";
import { writeAuditLog } from "@/server/services/audit";
import { getSettingsGroup } from "@/server/services/settings";
import { purgeExpiredPageViews } from "@/server/services/visitors";

export type VisitorsAdminState = {
  ok?: boolean;
  message?: string;
};

export async function purgeVisitorRawDataAction(
  _prev: VisitorsAdminState,
  formData: FormData,
): Promise<VisitorsAdminState> {
  void formData;
  try {
    if (!(await hasTrustedOrigin())) return { ok: false, message: "Permintaan tidak valid." };
    const admin = await requireAdmin();
    const [visitors, general] = await Promise.all([
      getSettingsGroup("visitors"),
      getSettingsGroup("general"),
    ]);
    const cutoff = await purgeExpiredPageViews(visitors.retentionDays, general.timezone || "Asia/Jakarta");
    await writeAuditLog({
      actorId: admin.id,
      action: "visitors.purge",
      target: "page_views",
      meta: { retentionDays: visitors.retentionDays, cutoff: cutoff.toISOString() },
    });
    revalidatePath("/admin/visitors");
    return {
      ok: true,
      message: `Data mentah lebih lama dari ${visitors.retentionDays} hari dihapus (agregat harian tetap).`,
    };
  } catch {
    return { ok: false, message: "Gagal membersihkan data kunjungan." };
  }
}
