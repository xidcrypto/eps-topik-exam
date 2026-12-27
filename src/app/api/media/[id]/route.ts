import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { getCurrentUser } from "@/server/auth/session";
import { getMediaRecord, resolveMediaAbsolutePath } from "@/server/services/media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

function parseRange(rangeHeader: string | null, size: number) {
  if (!rangeHeader?.startsWith("bytes=")) return null;
  const [startText, endText] = rangeHeader.replace("bytes=", "").split("-", 2);
  const start = startText ? Number(startText) : Number.NaN;
  const end = endText ? Number(endText) : size - 1;
  if (!Number.isFinite(start) || start < 0 || start >= size || end < start) return null;
  return { start, end: Math.min(end, size - 1) };
}

export async function GET(request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });

  const record = await getMediaRecord(id);
  if (!record) return new Response("Not found", { status: 404 });

  let absolutePath: string;
  try {
    absolutePath = await resolveMediaAbsolutePath(record.path);
  } catch {
    return new Response("Not found", { status: 404 });
  }

  const fileStat = await stat(absolutePath);
  const size = fileStat.size;
  const range = parseRange(request.headers.get("range"), size);
  const headers = new Headers({
    "Content-Type": record.mime,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });

  if (range) {
    headers.set("Content-Range", `bytes ${range.start}-${range.end}/${size}`);
    headers.set("Content-Length", String(range.end - range.start + 1));
    const stream = createReadStream(absolutePath, { start: range.start, end: range.end });
    return new Response(Readable.toWeb(stream) as unknown as BodyInit, { status: 206, headers });
  }

  headers.set("Content-Length", String(size));
  const stream = createReadStream(absolutePath);
  return new Response(Readable.toWeb(stream) as unknown as BodyInit, { status: 200, headers });
}
