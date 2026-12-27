import { hasTrustedOrigin } from "@/server/auth/origin";
import { getCurrentUser } from "@/server/auth/session";
import { saveUploadedMedia } from "@/server/services/media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    if (!await hasTrustedOrigin()) {
      return Response.json({ ok: false, message: "Permintaan tidak valid." }, { status: 403 });
    }
    const user = await getCurrentUser();
    if (!user) return Response.json({ ok: false, message: "Unauthorized" }, { status: 401 });
    if (user.role !== "admin") return Response.json({ ok: false, message: "Forbidden" }, { status: 403 });
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return Response.json({ ok: false, message: "Berkas tidak valid." }, { status: 400 });
    }
    const result = await saveUploadedMedia(file, user.id);
    return Response.json(result, { status: result.ok ? 201 : 400 });
  } catch {
    return Response.json({ ok: false, message: "Unggahan gagal." }, { status: 500 });
  }
}
