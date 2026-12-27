import "server-only";
import { randomUUID } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/server/db";
import { sessions, settings, users } from "@/server/db/schema";
import { loginSchema, registrationSchema, type AuthFormState } from "@/lib/validation/auth";
import { allowAuthAttempt } from "./rate-limit";
import { getDummyPasswordHash, hashPassword, verifyPassword } from "./password";
import { hashToken, newSession, validSessionToken } from "./tokens";

export type SessionUser = Pick<typeof users.$inferSelect, "id" | "name" | "email" | "role">;
type AuthResult = { ok: false; state: AuthFormState } | { ok: true; token: string; expiresAt: Date; role: SessionUser["role"] };
const failedLogin: AuthResult = { ok: false, state: { message: "Email atau kata sandi salah, atau akun tidak aktif." } };
const limited: AuthResult = { ok: false, state: { message: "Terlalu banyak percobaan. Silakan coba lagi dalam 15 menit." } };
const registrationClosed: AuthResult = { ok: false, state: { message: "Pendaftaran sedang ditutup." } };

export async function isRegistrationOpen() {
  const [setting] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, "registration_open"));
  return setting?.value === true;
}

export async function registerAccount(input: unknown, previousToken?: string): Promise<AuthResult> {
  const parsed = registrationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, state: { errors: parsed.error.flatten().fieldErrors } };
  const { name, email, password } = parsed.data;
  if (!await allowAuthAttempt("register", email)) return limited;
  if (!await isRegistrationOpen()) return registrationClosed;
  const passwordHash = await hashPassword(password);
  const id = randomUUID();
  const session = newSession(id);
  try {
    return await db.transaction(async (tx) => {
      const [setting] = await tx.select().from(settings).where(eq(settings.key, "registration_open")).for("update");
      if (setting?.value !== true) return registrationClosed;
      const now = new Date();
      await tx.insert(users).values({ id, name, email, passwordHash, role: "student", createdAt: now, updatedAt: now });
      if (validSessionToken(previousToken)) await tx.delete(sessions).where(eq(sessions.tokenHash, hashToken(previousToken)));
      await tx.insert(sessions).values(session.row);
      return { ok: true, token: session.token, expiresAt: session.row.expiresAt, role: "student" };
    });
  } catch (error) {
    const cause = error as { code?: string; cause?: { code?: string } };
    if (cause.code === "ER_DUP_ENTRY" || cause.cause?.code === "ER_DUP_ENTRY") {
      return { ok: false, state: { message: "Pendaftaran tidak dapat diselesaikan. Gunakan email lain atau masuk jika sudah memiliki akun." } };
    }
    throw error;
  }
}

export async function loginAccount(input: unknown, previousToken?: string): Promise<AuthResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, state: { errors: parsed.error.flatten().fieldErrors } };
  const { email, password } = parsed.data;
  if (!await allowAuthAttempt("login", email)) return limited;
  const [user] = await db.select().from(users).where(eq(users.email, email));
  const matches = await verifyPassword(user?.passwordHash ?? await getDummyPasswordHash(), password);
  if (!user || !matches || !user.active) return failedLogin;
  return db.transaction(async (tx) => {
    const [current] = await tx.select().from(users).where(eq(users.id, user.id)).for("update");
    if (!current?.active || current.passwordHash !== user.passwordHash) return failedLogin;
    const session = newSession(current.id);
    if (validSessionToken(previousToken)) await tx.delete(sessions).where(eq(sessions.tokenHash, hashToken(previousToken)));
    await tx.insert(sessions).values(session.row);
    return { ok: true, token: session.token, expiresAt: session.row.expiresAt, role: current.role };
  });
}

export async function findSessionUser(token: string | undefined): Promise<SessionUser | null> {
  if (!validSessionToken(token)) return null;
  const [user] = await db.select({ id: users.id, name: users.name, email: users.email, role: users.role })
    .from(sessions).innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date()), eq(users.active, true)));
  return user ?? null;
}

export async function revokeSession(token: string | undefined) {
  if (validSessionToken(token)) await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
}
