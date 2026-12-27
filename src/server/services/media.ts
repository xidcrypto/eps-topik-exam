import "server-only";
import { createReadStream } from "node:fs";
import { access, mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { and, desc, eq, or } from "drizzle-orm";
import { env } from "@/lib/env";
import { db } from "@/server/db";
import { media, options, questions } from "@/server/db/schema";
import { writeAuditLog } from "./audit";

const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const AUDIO_MAX_BYTES = 20 * 1024 * 1024;

type DetectedMedia = {
  type: "image" | "audio";
  mime: string;
  extension: string;
};

function detectMedia(buffer: Buffer): DetectedMedia | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { type: "image", mime: "image/jpeg", extension: "jpg" };
  }
  if (
    buffer.length >= 8
    && buffer[0] === 0x89
    && buffer[1] === 0x50
    && buffer[2] === 0x4e
    && buffer[3] === 0x47
  ) {
    return { type: "image", mime: "image/png", extension: "png" };
  }
  if (
    buffer.length >= 12
    && buffer.subarray(0, 4).toString("ascii") === "RIFF"
    && buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { type: "image", mime: "image/webp", extension: "webp" };
  }
  if (
    buffer.length >= 12
    && buffer.subarray(0, 4).toString("ascii") === "RIFF"
    && buffer.subarray(8, 12).toString("ascii") === "WAVE"
  ) {
    return { type: "audio", mime: "audio/wav", extension: "wav" };
  }
  if (buffer.length >= 4 && buffer.subarray(0, 4).toString("ascii") === "OggS") {
    return { type: "audio", mime: "audio/ogg", extension: "ogg" };
  }
  if (buffer.length >= 3 && buffer.subarray(0, 3).toString("ascii") === "ID3") {
    return { type: "audio", mime: "audio/mpeg", extension: "mp3" };
  }
  if (buffer.length >= 2 && buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0) {
    return { type: "audio", mime: "audio/mpeg", extension: "mp3" };
  }
  if (buffer.length >= 12 && buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    return { type: "audio", mime: "audio/mp4", extension: "m4a" };
  }
  return null;
}

function storageRoot() {
  return path.resolve(env.STORAGE_DIR);
}

async function ensureStorage() {
  await mkdir(storageRoot(), { recursive: true });
}

export async function saveUploadedMedia(file: File, actorId: string) {
  if (!(file instanceof File) || file.size <= 0) {
    return { ok: false as const, message: "Berkas media kosong atau tidak valid." };
  }
  if (file.size > AUDIO_MAX_BYTES) {
    return { ok: false as const, message: "Ukuran berkas melebihi batas 20 MB." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectMedia(buffer);
  if (!detected) {
    return { ok: false as const, message: "Jenis berkas tidak didukung. Gunakan JPEG, PNG, WebP, MP3, WAV, OGG, atau M4A." };
  }
  if (detected.type === "image" && buffer.length > IMAGE_MAX_BYTES) {
    return { ok: false as const, message: "Ukuran gambar melebihi batas 5 MB." };
  }

  await ensureStorage();
  const id = randomUUID();
  const relativePath = path.posix.join(detected.type, `${id}.${detected.extension}`);
  const absolutePath = path.join(storageRoot(), relativePath);
  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, buffer, { flag: "wx" });

  const originalName = path.basename(file.name || `upload.${detected.extension}`).slice(0, 255);
  await db.insert(media).values({
    id,
    type: detected.type,
    path: relativePath,
    mime: detected.mime,
    size: buffer.length,
    originalName,
    createdBy: actorId,
    createdAt: new Date(),
  });
  await writeAuditLog({
    actorId,
    action: "media.upload",
    target: id,
    meta: { type: detected.type, mime: detected.mime, size: buffer.length },
  });
  return { ok: true as const, media: { id, type: detected.type, mime: detected.mime, size: buffer.length, originalName } };
}

export async function listMedia(type?: "image" | "audio", limit = 50) {
  const query = db.select({
    id: media.id,
    type: media.type,
    mime: media.mime,
    size: media.size,
    originalName: media.originalName,
    createdAt: media.createdAt,
  }).from(media).orderBy(desc(media.createdAt)).limit(Math.min(Math.max(limit, 1), 100));
  if (type) return query.where(eq(media.type, type));
  return query;
}

export async function getMediaRecord(id: string) {
  const [row] = await db.select().from(media).where(eq(media.id, id));
  return row ?? null;
}

export async function resolveMediaAbsolutePath(relativePath: string) {
  const root = storageRoot();
  const absolute = path.resolve(root, relativePath);
  if (!absolute.startsWith(root + path.sep) && absolute !== root) {
    throw new Error("Invalid media path.");
  }
  await access(absolute);
  return absolute;
}

export function openMediaStream(absolutePath: string, start?: number, end?: number) {
  if (start !== undefined && end !== undefined) {
    return createReadStream(absolutePath, { start, end });
  }
  return createReadStream(absolutePath);
}

export async function deleteMedia(id: string, actorId: string) {
  const [row] = await db.select().from(media).where(eq(media.id, id));
  if (!row) return { ok: false as const, message: "Media tidak ditemukan." };

  const [questionRef] = await db.select({ id: questions.id }).from(questions)
    .where(or(eq(questions.imageId, id), eq(questions.audioId, id))).limit(1);
  const [optionRef] = await db.select({ id: options.id }).from(options)
    .where(eq(options.imageId, id)).limit(1);
  if (questionRef || optionRef) {
    return { ok: false as const, message: "Media masih dipakai soal atau pilihan. Lepas tautan dulu." };
  }

  await db.delete(media).where(eq(media.id, id));
  try {
    const absolute = await resolveMediaAbsolutePath(row.path);
    await unlink(absolute);
  } catch {
    // Database row is gone; orphaned file can be cleaned later.
  }
  await writeAuditLog({ actorId, action: "media.delete", target: id });
  return { ok: true as const };
}

export async function mediaExists(id: string, type?: "image" | "audio") {
  const [row] = await db.select({ id: media.id }).from(media).where(
    type ? and(eq(media.id, id), eq(media.type, type)) : eq(media.id, id),
  );
  return Boolean(row);
}
