import "server-only";
import { randomUUID } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { announcements } from "@/server/db/schema";

export type AnnouncementStatus = "draft" | "scheduled" | "published" | "hidden";

export async function listAnnouncementsAdmin() {
  const rows = await db.select().from(announcements).orderBy(desc(announcements.updatedAt));
  return rows.map(serialize);
}

/** Public banners currently visible (published/scheduled within window). */
export async function listActiveAnnouncements() {
  const now = new Date();
  const rows = await db
    .select()
    .from(announcements)
    .orderBy(desc(announcements.updatedAt));

  return rows
    .filter((row) => {
      if (row.status === "hidden" || row.status === "draft") return false;
      if (row.status !== "published" && row.status !== "scheduled") return false;
      if (row.startsAt && row.startsAt > now) return false;
      if (row.endsAt && row.endsAt < now) return false;
      return true;
    })
    .map((row) => ({
      id: row.id,
      title: row.title,
      body: row.body,
    }));
}

export async function getAnnouncement(id: string) {
  const [row] = await db.select().from(announcements).where(eq(announcements.id, id));
  return row ? serialize(row) : null;
}

export async function createAnnouncement(input: {
  title: string;
  body: string;
  status: AnnouncementStatus;
  startsAt: Date | null;
  endsAt: Date | null;
}) {
  const now = new Date();
  const id = randomUUID();
  await db.insert(announcements).values({
    id,
    title: input.title,
    body: input.body,
    status: input.status,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    createdAt: now,
    updatedAt: now,
  });
  return id;
}

export async function updateAnnouncement(
  id: string,
  input: {
    title: string;
    body: string;
    status: AnnouncementStatus;
    startsAt: Date | null;
    endsAt: Date | null;
  },
) {
  await db
    .update(announcements)
    .set({
      title: input.title,
      body: input.body,
      status: input.status,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      updatedAt: new Date(),
    })
    .where(eq(announcements.id, id));
}

export async function deleteAnnouncement(id: string) {
  await db.delete(announcements).where(eq(announcements.id, id));
}

function serialize(row: typeof announcements.$inferSelect) {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    status: row.status,
    startsAt: row.startsAt?.toISOString() ?? null,
    endsAt: row.endsAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
